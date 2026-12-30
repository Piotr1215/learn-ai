# make check     everything that can be checked, as the hooks and CI do it
# make teaching  what each lesson still gets wrong, or one lesson: make teaching LESSON=next
# make storyboard LESSON=next  the lesson as a reader meets it, to be read by a person. It fails nothing
# make paid      take repaired problems off the list of old ones
# make hooks     once per clone: test every commit, and every push to main, before it happens
.PHONY: check teaching storyboard paid hooks
check:
	npm test
teaching:
	node tools/teaching.mjs $(LESSON)
storyboard:
	@node tools/storyboard.mjs $(LESSON)
paid:
	node tools/teaching.mjs --paid
hooks:
	git config core.hooksPath .githooks
