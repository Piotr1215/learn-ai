Feature: Learn how a model changes by training the same model across lessons

  Scenario: Start the course from the first page
    When I start with lesson 1
    Then I see the exercise with its choices
    And the explanation, facts and sources are on the same page
    And no link leads to a second version of the lesson

  Scenario: Read what training changed
    Given I have trained my model for the first time
    Then I see the same line finished before and after training
    And I read that the first word was a guess

  Scenario: See the weights change
    Given both weights are 0
    When I train on two lines
    Then each word shows its weight and the drink it pushes towards
    When I train on one more line
    Then only the weight of its word grows
    And another message gets the other drink with the same weights

  Scenario: Look at my model without leaving the lesson
    Given I have finished training at the end of an exercise
    Then the model panel opens below the Python section without moving me away from the result
    When I select “View my model”
    Then I see the change from that lesson

  Scenario: Test a shorter line without changing the model
    Given I have trained on my file, the embedding examples and my two drinks
    When I remove “drink” from “On a cold morning I drink” and ask my model
    Then I see the prediction under the button
    When I add “drink” from the word list and ask again
    Then I see the prediction for the longer line
    And asking either question leaves my weights unchanged

  Scenario: Try another example from the same starting point
    Given I have trained on my two drinks
    When I teach a third line, reload and undo that round
    And I teach the other line
    Then the result matches choosing that other line directly
    And inspecting an earlier round changes no weights

  Scenario: See the cost of trial and error
    Given both copies can be wrong while giving different chances to my word
    When I try a higher and lower value for one weight
    Then I see what it would cost to try both values for every weight
    When I trace the same error backwards
    Then I can compare the directions for that weight and apply one correction
    And I can reproduce that correction in Python with the same starting numbers

  Scenario: Explore a step that spoils an earlier answer
    Given I opened the optional learning rate experiment
    When I compare the largest step with a smaller one
    Then I can check both earlier answers on each copy
    And I cannot keep the largest step

  Scenario: Check an unseen example
    Given my model has practised the cat and dog sentences
    When I turn those sentences into questions in the optional overfitting experiment
    Then I can compare its answers on familiar sentences and new questions
    When I train on questions with “my” instead of “the”
    Then I can check the same two questions without giving away the answers

  Scenario: Recover after a partial storage failure
    Given this tab can store only one of my file and my model
    When I save both
    Then I can continue using them in memory
    And I see a warning even if the second save succeeded
    When saving the failed item succeeds
    Then the warning clears

  Scenario: Ask for help without a browser integration
    Given my browser has no assistant API
    When I open Help during a lesson
    Then a hint and an editable question refer to this step
    And copying the question sends nothing to an outside service

  Scenario: Finish a quiz on a phone
    Given I have answered a question incorrectly
    Then the explanation comes before the next button
    When I finish and retry
    Then I see only missed questions and my first score is kept

  Scenario: The first script fails to download
    Given I have saved training rounds in this tab
    When the first script fails to load on a lesson link
    Then I see how to reload the lesson
    When the script is available and I reload the tab
    Then the requested lesson opens with the same model and no recovery message
