// PVTKSaveLogin v3 — giữ đăng nhập khi treo nền (Immortalizer).
// 1) Gọi các hàm lưu của GameStore (ăn trên Bản 2 & Bản 1 non-speed).
// 2) Định kỳ kích hoạt CHU KỲ chuyển-nền-rồi-quay-lại để game chạy luồng
//    "lưu khi vào nền" thật của nó (cần cho build Speed). Có khôi phục active
//    ngay sau đó nên vẫn chơi bình thường.
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>

static const char *kSave[] = { "saveRMS", "saveSystem", "saveSetting", "synchronizeSaved" };

static void gamestore_flush(void) {
    @try {
        Class GS = objc_getClass("GameStore"); if (!GS) return;
        id inst = ((id(*)(id,SEL))objc_msgSend)((id)GS, sel_registerName("sharedInstance")); if (!inst) return;
        SEL rs = sel_registerName("respondsToSelector:");
        for (int i=0;i<4;i++){ SEL s=sel_registerName(kSave[i]);
            if (((BOOL(*)(id,SEL,SEL))objc_msgSend)(inst,rs,s)) ((void(*)(id,SEL))objc_msgSend)(inst,s); }
    } @catch (__unused NSException *e) {}
}

static void post(NSNotificationName n) {
    @try { [[NSNotificationCenter defaultCenter] postNotificationName:n object:[UIApplication sharedApplication]]; }
    @catch (__unused NSException *e) {}
}

static void save_cycle(void) {
    // chạy luồng lưu-khi-vào-nền của game, rồi khôi phục active ngay
    post(UIApplicationWillResignActiveNotification);
    post(UIApplicationDidEnterBackgroundNotification);
    gamestore_flush();
    post(UIApplicationWillEnterForegroundNotification);
    post(UIApplicationDidBecomeActiveNotification);
}

__attribute__((constructor))
static void PVTKSaveLogin_init(void) {
    dispatch_async(dispatch_get_main_queue(), ^{
        [NSTimer scheduledTimerWithTimeInterval:60.0 repeats:YES block:^(NSTimer *t){ save_cycle(); }];
        NSLog(@"[PVTKSaveLogin] v3 installed (save-cycle every 60s)");
    });
}
