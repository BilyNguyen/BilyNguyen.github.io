// PVTKSaveLogin — ép lưu định kỳ để GIỮ tài khoản/mật khẩu khi dùng Immortalizer (treo nền).
// Vì Immortalizer giữ app sống, app không bao giờ "chuyển nền/thoát" -> NSUserDefaults không
// được ghi xuống đĩa -> mất đăng nhập khi tắt. Tweak này cứ 15s gọi GameStore saveSystem +
// synchronizeSaved (chính là hàm ghi xuống đĩa của game) nên tài khoản luôn được lưu.
#import <Foundation/Foundation.h>
#import <objc/runtime.h>
#import <objc/message.h>

static void pvtk_flush(void) {
    @try {
        Class GS = objc_getClass("GameStore");
        if (!GS) return;
        id inst = ((id (*)(id, SEL))objc_msgSend)((id)GS, sel_registerName("sharedInstance"));
        if (!inst) return;
        SEL respond = sel_registerName("respondsToSelector:");
        SEL s1 = sel_registerName("saveSystem");
        SEL s2 = sel_registerName("synchronizeSaved");
        if (((BOOL (*)(id, SEL, SEL))objc_msgSend)(inst, respond, s1))
            ((void (*)(id, SEL))objc_msgSend)(inst, s1);
        if (((BOOL (*)(id, SEL, SEL))objc_msgSend)(inst, respond, s2))
            ((void (*)(id, SEL))objc_msgSend)(inst, s2);
    } @catch (__unused NSException *e) {}
}

__attribute__((constructor))
static void PVTKSaveLogin_init(void) {
    dispatch_async(dispatch_get_main_queue(), ^{
        [NSTimer scheduledTimerWithTimeInterval:15.0 repeats:YES block:^(NSTimer *t) { pvtk_flush(); }];
        NSLog(@"[PVTKSaveLogin] installed (periodic GameStore flush every 15s)");
    });
}
