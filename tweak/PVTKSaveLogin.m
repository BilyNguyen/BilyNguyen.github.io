// PVTKSaveLogin v4 — tự lưu & tự điền tài khoản/mật khẩu ở tầng UIKit.
// Form đăng nhập của game là UITextField gốc. Khi bấm OK (logicLogin:) đọc 2 ô
// -> ghi ra file trong Documents (LiveContainer giữ lại). Khi game tạo form
// đăng nhập (+createLoginFormWithUserName:andPassword:) mà trống -> điền từ file.
// Không phụ thuộc cách lưu nội bộ của game nên hợp cho mọi build (kể cả Speed).
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>

static NSString *savePath(void){
    NSArray *p = NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES);
    return [[p firstObject] stringByAppendingPathComponent:@"pvtk_login.plist"];
}
static void collectFields(UIView *v, NSMutableArray *out){
    if (!v) return;
    for (UIView *s in v.subviews){
        if ([s isKindOfClass:[UITextField class]] && s.window && !s.hidden) [out addObject:s];
        collectFields(s, out);
    }
}
static void captureLogin(void){
    @try{
        NSMutableArray *f=[NSMutableArray array];
        for (UIWindow *w in [UIApplication sharedApplication].windows){ if (w.hidden) continue; collectFields(w,f); }
        if (f.count < 2) return;
        [f sortUsingComparator:^NSComparisonResult(UITextField *a, UITextField *b){
            CGFloat ya=[a convertRect:a.bounds toView:nil].origin.y, yb=[b convertRect:b.bounds toView:nil].origin.y;
            return ya<yb?NSOrderedAscending:(ya>yb?NSOrderedDescending:NSOrderedSame); }];
        UITextField *acc=f[0], *pwd=f[1];
        NSString *u=acc.text?:@"", *p=pwd.text?:@"";
        if (u.length>0 && p.length>0){ [@{@"u":u,@"p":p} writeToFile:savePath() atomically:YES];
            NSLog(@"[PVTKSaveLogin] captured login (%lu chars acc)", (unsigned long)u.length); }
    }@catch(__unused NSException *e){}
}

static void (*orig_logicLogin)(id,SEL,id);
static void my_logicLogin(id self, SEL _cmd, id a){ captureLogin(); if (orig_logicLogin) orig_logicLogin(self,_cmd,a); }

static id (*orig_createLogin)(id,SEL,id,id);
static id my_createLogin(id self, SEL _cmd, id user, id pass){
    @try{
        if (user==nil || [user length]==0){
            NSDictionary *d=[NSDictionary dictionaryWithContentsOfFile:savePath()];
            if (d[@"u"]){ user=d[@"u"]; pass=d[@"p"]?:@""; NSLog(@"[PVTKSaveLogin] restored login"); }
        }
    }@catch(__unused NSException *e){}
    return orig_createLogin ? orig_createLogin(self,_cmd,user,pass) : nil;
}

__attribute__((constructor))
static void PVTKSaveLogin_init(void){
    dispatch_async(dispatch_get_main_queue(), ^{
        Class GF=objc_getClass("GameForm");
        if (GF){
            Method m1=class_getInstanceMethod(GF, sel_registerName("logicLogin:"));
            if (m1){ orig_logicLogin=(void(*)(id,SEL,id))method_getImplementation(m1); method_setImplementation(m1,(IMP)my_logicLogin); }
            Method m2=class_getClassMethod(GF, sel_registerName("createLoginFormWithUserName:andPassword:"));
            if (m2){ orig_createLogin=(id(*)(id,SEL,id,id))method_getImplementation(m2); method_setImplementation(m2,(IMP)my_createLogin); }
            NSLog(@"[PVTKSaveLogin] v4 installed (logicLogin=%p createLogin=%p)", (void*)orig_logicLogin,(void*)orig_createLogin);
        } else NSLog(@"[PVTKSaveLogin] v4: GameForm not found");
    });
}
