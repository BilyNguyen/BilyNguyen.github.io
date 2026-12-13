// PVTKAuto v1 — chỉ AUTO ĐÁNH TRONG TRẬN (an toàn, để test trước)
// App: TheWorld_appstore (cocos2d Obj-C, arm64). Ép doAutoFight khi tới lượt.
#import <Foundation/Foundation.h>

static BOOL gAuto = YES;

@interface BattlePanel : NSObject
- (void)doAutoFight;
- (BOOL)isReady;
@end

%hook BattlePanel
- (void)logic:(int)dt {
    %orig;
    if (!gAuto) return;
    @try {
        if ([self isReady]) {
            [self doAutoFight];
        }
    } @catch (__unused NSException *e) {}
}
%end

%ctor {
    NSLog(@"[PVTKAuto] v1 loaded (auto-fight in battle)");
}
