TARGET := iphone:clang:latest:10.0
ARCHS := arm64
include $(THEOS)/makefiles/common.mk
LIBRARY_NAME := PVTKSaveLogin
PVTKSaveLogin_FILES := PVTKSaveLogin.m
PVTKSaveLogin_CFLAGS := -fobjc-arc -Wno-deprecated-declarations
PVTKSaveLogin_FRAMEWORKS := Foundation UIKit
include $(THEOS_MAKE_PATH)/library.mk
