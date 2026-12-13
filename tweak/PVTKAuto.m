// PVTKAuto v1 — AUTO ĐÁNH TRONG TRẬN, swizzle ObjC runtime thuần (KHÔNG dùng CydiaSubstrate)
// Giống cách Immortalizer/AutoSkip hook -> nạp được trên sideload/LiveContainer.
#import <Foundation/Foundation.h>
#import <objc/runtime.h>
#import <objc/message.h>

static BOOL gAuto = YES;
static void (*orig_BattlePanel_logic)(id, SEL, int) = NULL;

static void my_BattlePanel_logic(id self, SEL _cmd, int dt) {
    if (orig_BattlePanel_logic) orig_BattlePanel_logic(self, _cmd, dt);
    if (!gAuto) return;
    @try {
        BOOL ready = ((BOOL (*)(id, SEL))objc_msgSend)(self, sel_registerName("isReady"));
        if (ready) {
            ((void (*)(id, SEL))objc_msgSend)(self, sel_registerName("doAutoFight"));
        }
    } @catch (__unused NSException *e) {}
}

__attribute__((constructor))
static void PVTKAuto_init(void) {
    Class c = objc_getClass("BattlePanel");
    if (!c) { NSLog(@"[PVTKAuto] BattlePanel not found"); return; }
    Method m = class_getInstanceMethod(c, sel_registerName("logic:"));
    if (!m) { NSLog(@"[PVTKAuto] logic: not found"); return; }
    orig_BattlePanel_logic = (void (*)(id, SEL, int))method_getImplementation(m);
    method_setImplementation(m, (IMP)my_BattlePanel_logic);
    NSLog(@"[PVTKAuto] v1 installed (objc swizzle, auto-fight)");
}
