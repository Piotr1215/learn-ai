# People work on the machine that runs this, so everything here runs at low priority, one test file at a time. CI runs the full set.
# make check     the offline tests
# make browser LESSON=next  play one exercise in Chrome. CI plays all of them
# make python    run every full Python program, as it is and with its suggested change. Needs uv
# make teaching  what each lesson still gets wrong, or one lesson: make teaching LESSON=next
# make storyboard LESSON=next  the lesson as a reader meets it, to be read by a person. It fails nothing
# make paid      take repaired problems off the list of old ones
# make ship      run every check on GitHub, then publish the current commit if it passed
# make hooks     once per clone: test every commit, and every push to main, before it happens
low := $(if $(CI),,nice -n 19)
.PHONY: check browser python teaching storyboard paid ship hooks
check:
	$(low) npm test
browser:
	$(if $(CI)$(LESSON),,$(error Choose a lesson, as in LESSON=next. make ship plays all of them on GitHub))
	$(low) node tools/browser.mjs $(LESSON)
python:
	$(low) node tools/python.mjs
teaching:
	$(low) node tools/teaching.mjs $(LESSON)
storyboard:
	@node tools/storyboard.mjs $(LESSON)
paid:
	node tools/teaching.mjs --paid
ship:
	tools/ship.sh
hooks:
	git config core.hooksPath .githooks
