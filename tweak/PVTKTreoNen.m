// PVTKTreoNen — giữ game PVTK2 chạy logic khi ở nền.
// Game chạy logic trong -[CCDirectorDisplayLink mainLoop:] (gọi [runningScene logicAll] rồi vẽ).
// Khi app xuống nền, CADisplayLink ngừng nên logic (nhận tín hiệu phó bản, đánh...) bị đứng.
// Tweak: một NSTimer trên main thread; nếu mainLoop không chạy quá 0.3 giây thì tự gọi
// [runningScene logicAll] (chỉ logic, KHÔNG vẽ OpenGL). Hai bên dùng chung khoá để không chạy chồng.
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>
#import <QuartzCore/QuartzCore.h>

static NSObject *gLock;
static volatile CFTimeInterval gLastMain = 0;
static void (*o_mainLoop)(id, SEL, id);

static void h_mainLoop(id self, SEL _cmd, id sender) {
    @synchronized (gLock) {
        gLastMain = CACurrentMediaTime();
        if (o_mainLoop) o_mainLoop(self, _cmd, sender);
    }
}

static void tickLogic(void) {
    if (CACurrentMediaTime() - gLastMain < 0.3) return;   // đang ở màn hình: game tự chạy
    @synchronized (gLock) {
        if (CACurrentMediaTime() - gLastMain < 0.3) return;
        @try {
            Class D = objc_getClass("CCDirector");
            if (!D) return;
            id d = ((id (*)(id, SEL))objc_msgSend)(D, sel_registerName("sharedDirector"));
            if (!d) return;
            id scene = ((id (*)(id, SEL))objc_msgSend)(d, sel_registerName("runningScene"));
            SEL la = sel_registerName("logicAll");
            if (scene && [scene respondsToSelector:la]) ((void (*)(id, SEL))objc_msgSend)(scene, la);
        } @catch (__unused NSException *e) {}
    }
}

__attribute__((constructor))
static void initTreoNen(void) {
    gLock = [NSObject new];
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
