# make check     the offline tests run by hooks and CI
# make browser   play each exercise in Chrome, or just one with LESSON=next
# make python    run every full Python program, as it is and with its suggested change. Needs uv
# make teaching  what each lesson still gets wrong, or one lesson: make teaching LESSON=next
# make storyboard LESSON=next  the lesson as a reader meets it, to be read by a person. It fails nothing
# make paid      take repaired problems off the list of old ones
# make hooks     once per clone: test every commit, and every push to main, before it happens
.PHONY: check browser python teaching storyboard paid hooks
check:
	npm test
browser:
	node tools/browser.mjs $(LESSON)
python:
	node tools/python.mjs
teaching:
	node tools/teaching.mjs $(LESSON)
storyboard:
	@node tools/storyboard.mjs $(LESSON)
paid:
	node tools/teaching.mjs --paid
hooks:
	git config core.hooksPath .githooks
