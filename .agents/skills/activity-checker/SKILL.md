---
name: activity-checker
description: Create and revise Java activity checkers for CodeGo with flexible, logic-focused grading and clear student feedback.
---

# CodeGo Activity Checker Guidelines

Use these guidelines when creating or revising Java JUnit checker files for CodeGo activities.

## Match the activity requirements

- Check the required package, class names, constructors, fields, methods, inheritance, interfaces, and behavior stated in the activity.
- Prefer reflection and focused checks for structure where appropriate; invoke methods with representative inputs to check behavior.
- Keep each failed check specific. Explain which requirement failed and what the student should review.
- Do not add requirements that are absent from the instructions or sample output.

## Keep printed output flexible

- Do not require an exact full output line, sentence, punctuation, capitalization, or spacing unless the activity explicitly says that exact text is required for program behavior.
- Prefer checking the underlying result, required data, and relevant meaning over literal presentation details.
- For messages such as `write()`, verify that output is non-empty, relevant to the object's type or action, and differs from the parent implementation when overriding is the lesson. Allow reasonable wording variations and minor typos that do not change the intended meaning.
- Avoid requiring labels such as `Point Size`, `Permanent`, or `Hardness` unless the instructions explicitly mandate those labels. Verify the actual values and details instead.
- If exact text is genuinely required, make the failure message show the expected text and explain that the activity requires it verbatim.

## Check user-facing output without overfitting

- Accept reasonable whitespace and formatting variations.
- Check that all required values or categories are present and associated with the correct item/section where that association matters.
- Avoid accidental matches where a value in one section could satisfy a check for another; scope checks to the relevant output portion when practical.
- Make sure Main/output checks validate that the required objects/actions are displayed, without duplicating brittle literal-message checks already covered elsewhere.

## Failure and checker reliability

- Distinguish student mistakes from checker/runtime infrastructure failures.
- Avoid tests that can hang indefinitely; use timeouts for student entry points that may read input or loop.
- A missing package/class should produce a direct message naming the expected package and class.
- When changing a checker, preserve prior valid approaches unless the instructions or user preference requires a change.
- Do not claim that a checker was run unless it was actually executed.
