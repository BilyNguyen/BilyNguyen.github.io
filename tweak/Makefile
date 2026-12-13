TARGET := iphone:clang:latest:10.0
ARCHS := arm64
include $(THEOS)/makefiles/common.mk
LIBRARY_NAME := PVTKAuto
PVTKAuto_FILES := PVTKAuto.m
PVTKAuto_CFLAGS := -fobjc-arc -Wno-deprecated-declarations
PVTKAuto_FRAMEWORKS := Foundation UIKit
include $(THEOS_MAKE_PATH)/library.mk
