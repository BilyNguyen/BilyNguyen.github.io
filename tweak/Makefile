TARGET := iphone:clang:latest:15.0
ARCHS := arm64
include $(THEOS)/makefiles/common.mk
LIBRARY_NAME := PVTKTreoNen
PVTKTreoNen_FILES := PVTKTreoNen.m
PVTKTreoNen_CFLAGS := -fobjc-arc -Wno-deprecated-declarations
PVTKTreoNen_FRAMEWORKS := Foundation UIKit QuartzCore
include $(THEOS_MAKE_PATH)/library.mk
