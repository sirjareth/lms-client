# Activity: Java String Class Methods

## Objective

Research and demonstrate eight commonly used Java `String` methods. For each method, understand what it does, write a simple example, and show the result in your program.

## Setup

Create `StringMethods_Activity.java` in the package:

```text
com.joysistvi.s10.activity
```

The file must contain a public class named `StringMethods_Activity` with a `main` method.

## Methods to Research and Demonstrate

Use the examples and values below so you can compare your program's results with the expected output.

| Method | What it does | Example | Expected result |
|---|---|---|---|
| `contains()` | Checks whether text contains a specified sequence of characters. | `"CodeGo Java Programming".contains("Java")` | `true` |
| `endsWith()` | Checks whether text ends with a specified sequence. | `"CodeGo Java Programming".endsWith("Programming")` | `true` |
| `startsWith()` | Checks whether text begins with a specified sequence. | `"CodeGo Java Programming".startsWith("CodeGo")` | `true` |
| `indexOf()` | Finds the zero-based index of the first occurrence of the specified text; returns `-1` if it is not found. | `"CodeGo Java Programming".indexOf("Java")` | `7` |
| `trim()` | Removes whitespace from the beginning and end of a string. | `"  CodeGo Java Programming  ".trim()` | `CodeGo Java Programming` |
| `replace()` | Replaces occurrences of a specified character or text sequence. | `"CodeGo Java Programming".replace("Java", "C++")` | `CodeGo C++ Programming` |
| `toCharArray()` | Converts a string into an array of characters. | `Arrays.toString("CodeGo".toCharArray())` | `[C, o, d, e, G, o]` |
| `valueOf()` | Converts a value, such as a number, into a `String`. | `String.valueOf(42)` | `42` |

## Requirements

1. In your code, demonstrate all eight methods using the examples in the table.
2. Print each result with a clear method label in this format:
   - `contains(): true`
   - `indexOf(): 7`
3. For `toCharArray()`, print the characters in their original order. You may use `Arrays.toString()` to display the array.
4. Add a short comment in your own words explaining what each method does.
5. Choose one method to present to the class. Explain its purpose and walk through your code example.

## Sample Output

```text
contains(): true
endsWith(): true
startsWith(): true
indexOf(): 7
trim(): CodeGo Java Programming
replace(): CodeGo C++ Programming
toCharArray(): [C, o, d, e, G, o]
valueOf(): 42
```

## Save, Run, and Submit

Run your program in your IDE and compare its results with the expected output. Push your work to GitHub and submit your main repository URL in CodeGo.
