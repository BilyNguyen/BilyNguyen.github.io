// v7 — LƯU & ĐIỀN LẠI tài khoản/mật khẩu ở tầng UIKit, kèm chữ báo trạng thái.
// logicLogin: (bấm OK) -> đọc 2 ô UITextField, ghi file. 
// +createLoginFormWithUserName:andPassword: (mở form) -> điền lại từ file.
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>

static NSString* savePath(void){
    return [[NSSearchPathForDirectoriesInDomains(NSDocumentDirectory,NSUserDomainMask,YES) firstObject] stringByAppendingPathComponent:@"pvtk_login.plist"];
}
static void toast(NSString *m){
    dispatch_async(dispatch_get_main_queue(), ^{ @try{
        UIWindow *w=[UIApplication sharedApplication].keyWindow;
        if(!w) for(UIWindow *x in [UIApplication sharedApplication].windows){ if(!x.hidden){w=x;break;} }
        if(!w) return;
        UILabel *l=[[UILabel alloc] initWithFrame:CGRectMake(8,150,w.bounds.size.width-16,40)];
        l.text=m; l.backgroundColor=[UIColor colorWithWhite:0 alpha:0.85]; l.textColor=[UIColor yellowColor];
        l.font=[UIFont boldSystemFontOfSize:15]; l.textAlignment=1; l.numberOfLines=2; l.layer.cornerRadius=6; l.clipsToBounds=YES;
        [w addSubview:l];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(3*NSEC_PER_SEC)),dispatch_get_main_queue(),^{[l removeFromSuperview];});
    }@catch(__unused NSException*e){} });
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
            if(u.length>0&&p.length>0){ [@{@"u":u,@"p":p} writeToFile:savePath() atomically:YES]; toast(@"[PVTK] ĐÃ LƯU tài khoản ✓"); }
            else toast(@"[PVTK] ô trống, chưa lưu"); }
        else toast([NSString stringWithFormat:@"[PVTK] chỉ thấy %lu ô",(unsigned long)f.count]);
    }@catch(__unused NSException*e){}
    if(o_ll)o_ll(s,c,a);
}
static id (*o_cl)(id,SEL,id,id);
static id h_cl(id s,SEL c,id user,id pass){
    @try{ NSDictionary *d=[NSDictionary dictionaryWithContentsOfFile:savePath()];
        if((user==nil||[user length]==0)&&d[@"u"]){ user=d[@"u"]; pass=d[@"p"]?:@""; toast(@"[PVTK] ĐIỀN LẠI từ file ✓"); }
        else toast([NSString stringWithFormat:@"[PVTK] tạo form (file:%@, user:%lu)", d?@"có":@"không",(unsigned long)[user length]]);
    }@catch(__unused NSException*e){}
    return o_cl?o_cl(s,c,user,pass):nil;
}
__attribute__((constructor))
static void init7(void){
    dispatch_async(dispatch_get_main_queue(), ^{
        Class GF=objc_getClass("GameForm"); Method m;
        if(GF){
            if((m=class_getInstanceMethod(GF,sel_registerName("logicLogin:")))){o_ll=(void*)method_getImplementation(m);method_setImplementation(m,(IMP)h_ll);}
            if((m=class_getClassMethod(GF,sel_registerName("createLoginFormWithUserName:andPassword:")))){o_cl=(void*)method_getImplementation(m);method_setImplementation(m,(IMP)h_cl);}
        }
    });
}
