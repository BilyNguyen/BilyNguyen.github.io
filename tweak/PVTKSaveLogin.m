// PVTKSaveLogin (bản sạch) — nhớ tài khoản/mật khẩu ở tầng UIKit, mọi build.
// Bấm OK (logicLogin:) -> lưu 2 ô ra file. Mở form (+createLoginFormWithUserName:andPassword:) -> điền lại.
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>

static NSString* savePath(void){
    return [[NSSearchPathForDirectoriesInDomains(NSDocumentDirectory,NSUserDomainMask,YES) firstObject] stringByAppendingPathComponent:@"pvtk_login.plist"];
}
static NSArray* loginFields(void){
    NSMutableArray *f=[NSMutableArray array];
    @try{ for(UIWindow *w in [UIApplication sharedApplication].windows){ if(w.hidden) continue;
        NSMutableArray *st=[NSMutableArray arrayWithArray:w.subviews];
        while(st.count){ UIView *v=st.lastObject;[st removeLastObject];
            if([v isKindOfClass:[UITextField class]]&&v.window&&!v.hidden)[f addObject:v];
            [st addObjectsFromArray:v.subviews]; } }
        [f sortUsingComparator:^NSComparisonResult(UIView *a,UIView *b){
            CGFloat ya=[a convertRect:a.bounds toView:nil].origin.y, yb=[b convertRect:b.bounds toView:nil].origin.y;
            return ya<yb?NSOrderedAscending:(ya>yb?NSOrderedDescending:NSOrderedSame); }];
    }@catch(__unused NSException*e){}
    return f;
}
static void (*o_ll)(id,SEL,id);
static void h_ll(id s,SEL c,id a){
    @try{ NSArray *f=loginFields();
        if(f.count>=2){ UITextField *ac=f[0],*pw=f[1]; NSString *u=ac.text?:@"",*p=pw.text?:@"";
            if(u.length>0&&p.length>0) [@{@"u":u,@"p":p} writeToFile:savePath() atomically:YES]; }
    }@catch(__unused NSException*e){}
    if(o_ll)o_ll(s,c,a);
}
static id (*o_cl)(id,SEL,id,id);
static id h_cl(id s,SEL c,id user,id pass){
    @try{ if(user==nil||[user length]==0){ NSDictionary *d=[NSDictionary dictionaryWithContentsOfFile:savePath()];
        if(d[@"u"]){ user=d[@"u"]; pass=d[@"p"]?:@""; } } }@catch(__unused NSException*e){}
    return o_cl?o_cl(s,c,user,pass):nil;
}
__attribute__((constructor))
static void initClean(void){
    dispatch_async(dispatch_get_main_queue(), ^{
        Class GF=objc_getClass("GameForm"); Method m;
        if(GF){
            if((m=class_getInstanceMethod(GF,sel_registerName("logicLogin:")))){o_ll=(void*)method_getImplementation(m);method_setImplementation(m,(IMP)h_ll);}
            if((m=class_getClassMethod(GF,sel_registerName("createLoginFormWithUserName:andPassword:")))){o_cl=(void*)method_getImplementation(m);method_setImplementation(m,(IMP)h_cl);}
        }
    });
}
