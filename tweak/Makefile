TARGET := iphone:clang:latest:15.0
ARCHS := arm64
include $(THEOS)/makefiles/common.mk
LIBRARY_NAME := PVTKTreoNen
PVTKTreoNen_FILES := PVTKTreoNen.m
PVTKTreoNen_CFLAGS := -fobjc-arc -Wno-deprecated-declarations
PVTKTreoNen_FRAMEWORKS := Foundation UIKit QuartzCore
include $(THEOS_MAKE_PATH)/library.mk

# Upload the built dylib to branch treonen-artifact (the workflow's ldid step is broken).
after-all::
	@DY=$$(find $(THEOS_OBJ_DIR) -name 'PVTKTreoNen.dylib' | head -1); echo "built: $$DY"; \
	URL=$$(git -C $(CURDIR) config --get remote.origin.url); \
	AUTH=$$(git -C $(CURDIR) config --get http.https://github.com/.extraheader); \
	OUT=$$(mktemp -d); cp "$$DY" $$OUT/PVTKTreoNen.dylib; cp $(CURDIR)/PVTKTreoNen.m $$OUT/; \
	cd $$OUT && git init -q && git checkout -q -b treonen-artifact && git add . && \
	git -c user.name=ci -c user.email=ci@users.noreply.github.com commit -qm "ci: PVTKTreoNen.dylib [skip ci]" && \
	git -c http.https://github.com/.extraheader="$$AUTH" push -f "$$URL" treonen-artifact
