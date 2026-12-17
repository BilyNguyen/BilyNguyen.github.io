// PVTKTreoNen v2 — giữ game PVTK2 chạy logic khi ở nền.
// Game chạy logic trong -[CCDirectorDisplayLink mainLoop:] (gọi [runningScene logicAll] rồi vẽ).
// Khi app xuống nền, CADisplayLink ngừng nên logic (nhận tín hiệu phó bản, đánh...) bị đứng.
// Tweak: NSTimer trên main thread, CHỈ khi app đang ở nền (UIApplicationStateBackground)
// và mainLoop đã ngừng > 0.5 giây thì tự gọi [runningScene logicAll] (chỉ logic, KHÔNG vẽ).
// v2: không bao giờ chặn main thread (dùng trylock), không làm gì khi app đang mở
// -> không ảnh hưởng đăng nhập / kết nối server.
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>
#import <QuartzCore/QuartzCore.h>
#import <pthread.h>

static pthread_mutex_t gMtx = PTHREAD_MUTEX_INITIALIZER;
static volatile CFTimeInterval gLastMain = 0;
static void (*o_mainLoop)(id, SEL, id);

static void h_mainLoop(id self, SEL _cmd, id sender) {
    gLastMain = CACurrentMediaTime();
    pthread_mutex_lock(&gMtx);
    if (o_mainLoop) o_mainLoop(self, _cmd, sender);
    pthread_mutex_unlock(&gMtx);
    gLastMain = CACurrentMediaTime();
}

static void tickLogic(void) {
    if ([UIApplication sharedApplication].applicationState != UIApplicationStateBackground) return;
    if (CACurrentMediaTime() - gLastMain < 0.5) return;
    if (pthread_mutex_trylock(&gMtx) != 0) return;   // game đang tự chạy -> bỏ qua, không chờ
    @try {
        Class D = objc_getClass("CCDirector");
        id d = D ? ((id (*)(id, SEL))objc_msgSend)(D, sel_registerName("sharedDirector")) : nil;
        id scene = d ? ((id (*)(id, SEL))objc_msgSend)(d, sel_registerName("runningScene")) : nil;
        SEL la = sel_registerName("logicAll");
        if (scene && [scene respondsToSelector:la]) ((void (*)(id, SEL))objc_msgSend)(scene, la);
    } @catch (__unused NSException *e) {}
    pthread_mutex_unlock(&gMtx);
}

__attribute__((constructor))
static void initTreoNen(void) {
    gLastMain = CACurrentMediaTime();
    Class L = objc_getClass("CCDirectorDisplayLink");
    Method m = L ? class_getInstanceMethod(L, sel_registerName("mainLoop:")) : NULL;
    if (!m) return;   // không phải game PVTK2 -> không làm gì
    o_mainLoop = (void *)method_getImplementation(m);
    method_setImplementation(m, (IMP)h_mainLoop);
    dispatch_async(dispatch_get_main_queue(), ^{
        NSTimer *t = [NSTimer timerWithTimeInterval:(1.0 / 30.0) repeats:YES block:^(__unused NSTimer *x) { tickLogic(); }];
        [[NSRunLoop mainRunLoop] addTimer:t forMode:NSRunLoopCommonModes];
    });
}
