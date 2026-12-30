# make check     everything that can be checked, as the hooks and CI do it
# make teaching  what each lesson still gets wrong, or one lesson: make teaching LESSON=next
# make paid      take repaired problems off the list of old ones
# make hooks     once per clone: test every commit, and every push to main, before it happens
.PHONY: check teaching paid hooks
check:
	npm test
teaching:
	node tools/teaching.mjs $(LESSON)
paid:
	node tools/teaching.mjs --paid
hooks:
	git config core.hooksPath .githooks
