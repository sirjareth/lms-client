# Activity: Java String Class Methods

## Objective

Learn how to use eight methods from Java's `String` class by writing and running your own examples.

## Setup

1. Create a Java file named `StringMethods_Activity.java`.
2. Place it in the package `com.joysistvi.s10.activity`.
3. Create a public class named `StringMethods_Activity` and include a `main` method.

```java
package com.joysistvi.s10.activity;

public class StringMethods_Activity {
    public static void main(String[] args) {
        // Your code goes here
    }
}
```

## Requirements

Demonstrate each of the following methods in your program. **You may choose your own strings, values, and examples.** Choose examples that help you explain what each method does.

1. **`contains()`** — Checks whether a string contains a specified sequence of characters.
2. **`endsWith()`** — Checks whether a string ends with a specified sequence.
3. **`startsWith()`** — Checks whether a string begins with a specified sequence.
4. **`indexOf()`** — Finds the index of the first occurrence of specified text. The index starts at `0`; the method returns `-1` if the text is not found.
5. **`trim()`** — Removes whitespace from the beginning and end of a string.
6. **`replace()`** — Replaces matching characters or text with other characters or text.
7. **`toCharArray()`** — Converts a string into an array of characters.
8. **`String.valueOf()`** — Converts a value, such as a number or boolean, into a string.

For each method:

- Include an actual method call in your Java code.
- Display the result using `System.out.println()`.
- Add a short comment explaining what your example demonstrates.
- Use clear labels so your trainer can identify each method and its result.

For `toCharArray()`, show the characters in their original order. You may print the array with `Arrays.toString()` or display its characters another way.

## Example Output Format

Your examples and results can be different. This only shows one way to organize the output:

```text
contains(): [your result]
endsWith(): [your result]
startsWith(): [your result]
indexOf(): [your result]
trim(): [your result]
replace(): [your result]
toCharArray(): [your result]
valueOf(): [your result]
```

## Presentation

Prepare to present **all ten methods**. For each method, be ready to explain what it does and walk through your code example and its result. Your trainer may choose which method you will present, so do not prepare only one method.

## Save, Run, and Submit

1. Save and run your program in your IDE.
2. Push your work to GitHub using `git add`, `git commit`, and `git push`.
3. Submit the main GitHub repository URL in CodeGo.

This activity will be **manually checked by your trainer**. Your examples and output do not need to match a fixed sample, but your program should demonstrate all eight methods clearly.
