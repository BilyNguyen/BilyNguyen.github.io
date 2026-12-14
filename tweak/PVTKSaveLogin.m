// PVTKSaveLogin v2 — ép lưu định kỳ để GIỮ tài khoản/mật khẩu khi dùng Immortalizer.
// Immortalizer giữ app sống -> app không "chuyển nền/thoát" -> game không ghi dữ liệu xuống đĩa.
// Bản 2 lưu qua NSUserDefaults (synchronizeSaved đủ); Bản 1 (đời cũ) lưu qua RMS -> cần saveRMS.
// Gọi tất cả các hàm lưu của GameStore (có kiểm tra tồn tại) mỗi 20s.
#import <Foundation/Foundation.h>
#import <objc/runtime.h>
#import <objc/message.h>

static const char *kSaveSelectors[] = { "saveRMS", "saveSystem", "saveSetting", "synchronizeSaved" };

static void pvtk_flush(void) {
    @try {
        Class GS = objc_getClass("GameStore");
        if (!GS) return;
        id inst = ((id (*)(id, SEL))objc_msgSend)((id)GS, sel_registerName("sharedInstance"));
        if (!inst) return;
        SEL respond = sel_registerName("respondsToSelector:");
        for (int i = 0; i < (int)(sizeof(kSaveSelectors)/sizeof(kSaveSelectors[0])); i++) {
            SEL s = sel_registerName(kSaveSelectors[i]);
            if (((BOOL (*)(id, SEL, SEL))objc_msgSend)(inst, respond, s))
                ((void (*)(id, SEL))objc_msgSend)(inst, s);
        }
    } @catch (__unused NSException *e) {}
}

__attribute__((constructor))
static void PVTKSaveLogin_init(void) {
    dispatch_async(dispatch_get_main_queue(), ^{
        [NSTimer scheduledTimerWithTimeInterval:20.0 repeats:YES block:^(NSTimer *t) { pvtk_flush(); }];
        NSLog(@"[PVTKSaveLogin] v2 installed (saveRMS+saveSystem+saveSetting+synchronizeSaved every 20s)");
    });
}
