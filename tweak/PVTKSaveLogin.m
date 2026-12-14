// v6 CHẨN ĐOÁN — dùng UIAlertController (chắc chắn hiện trên màn game).
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>

static UIViewController* topVC(void){
    UIViewController *r=nil;
    @try{
        r=[UIApplication sharedApplication].keyWindow.rootViewController;
        if(!r) for(UIWindow *w in [UIApplication sharedApplication].windows){ if(w.rootViewController){ r=w.rootViewController; break; } }
        while(r.presentedViewController) r=r.presentedViewController;
    }@catch(__unused NSException*e){}
    return r;
}
static void alertMsg(NSString *msg){
    dispatch_async(dispatch_get_main_queue(), ^{
        @try{
            UIViewController *t=topVC(); if(!t) return;
            if(t.presentedViewController) return;
            UIAlertController *ac=[UIAlertController alertControllerWithTitle:@"PVTK chẩn đoán" message:msg preferredStyle:UIAlertControllerStyleAlert];
            [ac addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:nil]];
            [t presentViewController:ac animated:NO completion:nil];
        }@catch(__unused NSException*e){}
    });
}
static int countFields(void){
    int n=0;
    @try{ for(UIWindow *w in [UIApplication sharedApplication].windows){ if(w.hidden) continue;
        NSMutableArray *st=[NSMutableArray arrayWithArray:w.subviews];
        while(st.count){ UIView *v=st.lastObject;[st removeLastObject];
            if([v isKindOfClass:[UITextField class]]&&v.window)n++; [st addObjectsFromArray:v.subviews]; } } }
    @catch(__unused NSException*e){}
    return n;
}
static void (*o_ll)(id,SEL,id);
static void h_ll(id s,SEL c,id a){ alertMsg([NSString stringWithFormat:@"logicLogin CHẠY — thấy %d ô",countFields()]); if(o_ll)o_ll(s,c,a); }
static void (*o_ok)(id,SEL,long long);
static void h_ok(id s,SEL c,long long a){ alertMsg([NSString stringWithFormat:@"okToGame(%lld) — thấy %d ô",a,countFields()]); if(o_ok)o_ok(s,c,a); }
static void (*o_cmd)(id,SEL);
static void h_cmd(id s,SEL c){ alertMsg([NSString stringWithFormat:@"commandAction — thấy %d ô",countFields()]); if(o_cmd)o_cmd(s,c); }

__attribute__((constructor))
static void init6(void){
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(5*NSEC_PER_SEC)),dispatch_get_main_queue(),^{
        Class GF=objc_getClass("GameForm");
        if(GF){ Method m;
            if((m=class_getInstanceMethod(GF,sel_registerName("logicLogin:")))){o_ll=(void*)method_getImplementation(m);method_setImplementation(m,(IMP)h_ll);}
            if((m=class_getInstanceMethod(GF,sel_registerName("okToGame:")))){o_ok=(void*)method_getImplementation(m);method_setImplementation(m,(IMP)h_ok);}
            if((m=class_getInstanceMethod(GF,sel_registerName("commandAction")))){o_cmd=(void*)method_getImplementation(m);method_setImplementation(m,(IMP)h_cmd);}
        }
        alertMsg([NSString stringWithFormat:@"v6 ĐÃ NẠP. GameForm=%@", GF?@"CÓ":@"KHÔNG"]);
    });
}
