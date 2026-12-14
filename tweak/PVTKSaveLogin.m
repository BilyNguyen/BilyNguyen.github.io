// PVTKSaveLogin v5 (CHẨN ĐOÁN) — hiện chữ vàng trên màn để biết tweak nạp chưa,
// bấm OK chạy hàm nào, có tìm thấy ô đăng nhập không. Không lưu gì nhiều, chỉ dò.
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>

static void toast(NSString *msg){
    dispatch_async(dispatch_get_main_queue(), ^{
        @try{
            UIWindow *w=[UIApplication sharedApplication].keyWindow;
            if(!w) for(UIWindow *x in [UIApplication sharedApplication].windows){ if(!x.hidden){ w=x; break; } }
            if(!w) return;
            UILabel *l=[[UILabel alloc] initWithFrame:CGRectMake(8,70,w.bounds.size.width-16,44)];
            l.text=msg; l.backgroundColor=[UIColor colorWithWhite:0 alpha:0.8]; l.textColor=[UIColor yellowColor];
            l.font=[UIFont boldSystemFontOfSize:14]; l.textAlignment=1; l.numberOfLines=2;
            l.layer.cornerRadius=6; l.clipsToBounds=YES;
            [w addSubview:l];
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(3.5*NSEC_PER_SEC)),dispatch_get_main_queue(),^{ [l removeFromSuperview]; });
        }@catch(__unused NSException*e){}
    });
}
static int countFields(void){
    int n=0;
    @try{
        for(UIWindow *w in [UIApplication sharedApplication].windows){
            if(w.hidden) continue;
            NSMutableArray *st=[NSMutableArray arrayWithArray:w.subviews];
            while(st.count){ UIView *v=st.lastObject; [st removeLastObject];
                if([v isKindOfClass:[UITextField class]] && v.window) n++;
                [st addObjectsFromArray:v.subviews]; }
        }
    }@catch(__unused NSException*e){}
    return n;
}

static void (*o_logicLogin)(id,SEL,id);
static void h_logicLogin(id s,SEL c,id a){ toast([NSString stringWithFormat:@"[PVTK] logicLogin chạy, thấy %d ô",countFields()]); if(o_logicLogin)o_logicLogin(s,c,a); }
static void (*o_okToGame)(id,SEL,long long);
static void h_okToGame(id s,SEL c,long long a){ toast([NSString stringWithFormat:@"[PVTK] okToGame(%lld), thấy %d ô",a,countFields()]); if(o_okToGame)o_okToGame(s,c,a); }
static void (*o_cmdAction)(id,SEL);
static void h_cmdAction(id s,SEL c){ toast([NSString stringWithFormat:@"[PVTK] commandAction, thấy %d ô",countFields()]); if(o_cmdAction)o_cmdAction(s,c); }

__attribute__((constructor))
static void PVTKSaveLogin_init(void){
    dispatch_async(dispatch_get_main_queue(), ^{
        Class GF=objc_getClass("GameForm");
        if(GF){
            Method m;
            if((m=class_getInstanceMethod(GF,sel_registerName("logicLogin:")))){ o_logicLogin=(void*)method_getImplementation(m); method_setImplementation(m,(IMP)h_logicLogin); }
            if((m=class_getInstanceMethod(GF,sel_registerName("okToGame:")))){ o_okToGame=(void*)method_getImplementation(m); method_setImplementation(m,(IMP)h_okToGame); }
            if((m=class_getInstanceMethod(GF,sel_registerName("commandAction")))){ o_cmdAction=(void*)method_getImplementation(m); method_setImplementation(m,(IMP)h_cmdAction); }
        }
        toast([NSString stringWithFormat:@"[PVTK] v5 ĐÃ NẠP. GameForm=%@", GF?@"CÓ":@"KHÔNG"]);
    });
}
