TARGET := iphone:clang:latest:10.0
ARCHS := arm64
include $(THEOS)/makefiles/common.mk
TWEAK_NAME := PVTKAuto
PVTKAuto_FILES := Tweak.x
PVTKAuto_CFLAGS := -fobjc-arc -Wno-deprecated-declarations
PVTKAuto_FRAMEWORKS := UIKit Foundation
include $(THEOS_MAKE_PATH)/tweak.mk
