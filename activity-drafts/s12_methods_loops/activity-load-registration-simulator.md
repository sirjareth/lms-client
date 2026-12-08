# Activity: Load Registration Simulator (Methods and Loops)

## Overview

Create a terminal-based Java program that simulates a USSD menu for browsing data promos. The program will use separate methods for each task, loops to keep menus active, and a reusable input method to validate numeric choices.

## Setup

1. Create `LoadRegistrationSimulator.java` in the package `com.joysistvi.day16.methods`.
2. Create a public class named `LoadRegistrationSimulator` with a `main` method.
3. Import and create one shared `Scanner` so all methods can read from the same terminal input:

```java
package com.joysistvi.day16.methods;

import java.util.Scanner;

public class LoadRegistrationSimulator {
    static Scanner scanner = new Scanner(System.in);

    public static void main(String[] args) {
        // Start the program here.
    }
}
```

## Program Flow

The program should follow this order:

1. Ask the user to enter the USSD code `*143#`.
2. If the code is incorrect, display `Invalid USSD Code!` and stop the current run.
3. If the code is correct, open the main menu.
4. Let the user select a promo category, then a promo.
5. Display that promo's details and let the user subscribe or exit.
6. Keep the main menu running until the user chooses Exit and confirms the exit.

## Required Methods

Split the program into methods with these names and responsibilities:

1. **`main(String[] args)`** — starts the flow by calling `dialUssdCode()`.
2. **`dialUssdCode()`** — displays the USSD instruction, reads the code, and calls `promptMainMenu()` only when the code is correct.
3. **`promptMainMenu()`** — uses a loop to keep displaying the main menu until the user exits. Use a `switch` statement to call the selected category method.
4. **`goPlusPromo()`** — displays the Go+ promo list and handles its selection.
5. **`goPromo()`** — displays the Go promo list and handles its selection.
6. **`goExtraPromo()`** — displays the GoEXTRA promo list and handles its selection.
7. **`unli5GPromo()`** — displays the UNLI 5G promo list and handles its selection.
8. **`allNetPromo()`** — displays the ALLNET promo list and handles its selection.
9. **`promoDetailsMenu(String promoName, int gb, int freeGB)`** — displays the selected promo details and handles Subscribe or Exit.
10. **`exitMethod()`** — asks the user to confirm exiting with `Y` or return to the main menu with `N`.
11. **`getInput(String prompt)`** — repeatedly prompts until the user enters a valid integer.

You may add a `clearScreen()` method using ANSI escape codes as an optional enhancement. The program must still work if the terminal does not support ANSI screen clearing.

## Numeric Input Helper

Add this helper method. It uses the shared class-level `scanner` declared in Setup:

```java
// Keeps asking until the user enters a valid integer
public static int getInput(String prompt) {
    while (true) {
        System.out.print(prompt);
        String input = scanner.nextLine().trim();

        try {
            return Integer.parseInt(input);
        } catch (NumberFormatException e) {
            System.out.println("Invalid Input. Please enter a number.");
        }
    }
}
```

Use `getInput()` for every numeric choice: the main menu, each promo list, and the Subscribe/Exit menu. Do not mix `scanner.nextInt()` with `scanner.nextLine()`; use the helper consistently to avoid leftover input in the scanner.

After `getInput()` returns an integer, validate that it is an available menu option. If it is not, display an invalid-choice message and ask again.

## Menu Requirements

### USSD Code

Display:

```text
Dial *143# to access Globe Services
Enter USSD Code:
```

Accept only `*143#`. An incorrect code should display `Invalid USSD Code!` and stop before showing the menus.

### Main Menu

The main menu must be inside a loop and display:

```text
        * Load Registration *
    [1] Go+
    [2] Go
    [3] GoEXTRA
    [4] UNLI 5G
    [5] ALLNET
    [0] Exit
Enter a choice:
```

Choices `1` through `5` open the matching promo menu. Choice `0` calls `exitMethod()`. A non-numeric choice or an unavailable number should show an error and allow the user to try again.

### Promo Menus

Each category must have its own method and show the correct promos:

```text
*** Go+ Promos ***
[1] Go+99
[2] Go+129
[3] Go+149
[4] Back
[0] Exit
```

```text
*** Go Promos ***
[1] Go50
[2] Go90
[3] Go120
[4] Back
[0] Exit
```

```text
*** GoEXTRA Promos ***
[1] GoEXTRA99
[2] GoEXTRA129
[3] GoEXTRA149
[4] Back
[0] Exit
```

```text
*** UNLI 5G Promos ***
[1] UNLI 5G 99
[2] UNLI 5G 149
[3] UNLI 5G 199
[4] Back
[0] Exit
```

```text
*** ALLNET Promos ***
[1] ALLNET99
[2] ALLNET149
[3] ALLNET199
[4] Back
[0] Exit
```

Choice `4` returns to the main menu. Choice `0` calls `exitMethod()`. Choices `1` through `3` open the selected promo details. Keep asking if the user enters an invalid choice.

### Promo Details and Actions

Display the selected promo name, a one-line promo description, and these choices:

```text
*** Go+99 Promo ***
-> Get 8 GB for all sites + 8GB
[1] Subscribe
[2] Exit
Enter a choice:
```

For Go+99, use the details shown above. Use the promo information provided by your instructor for other promos; do not invent data inclusions.

- Choice `1` displays `You are now subscribed to <promo name>` and ends the program.
- Choice `2` exits the program immediately.
- Any other choice displays an error and asks again.

### Exit Confirmation

When the user chooses `[0] Exit`, display:

```text
Are you sure that you want to exit the program?
[Y] Yes - Exit Program
[N] No - Return to Main Menu
Enter your choice:
```

- `Y` displays `Exiting...` and ends the program.
- `N` displays `Returning Back to Main Menu` and returns to the main menu loop.
- For any other input, ask for the confirmation again.

## Sample Run

```text
Dial *143# to access Globe Services
Enter USSD Code: *143#

        * Load Registration *
    [1] Go+
    [2] Go
    [3] GoEXTRA
    [4] UNLI 5G
    [5] ALLNET
    [0] Exit
Enter a choice: 1

        *** Go+ Promos ***
    [1] Go+99
    [2] Go+129
    [3] Go+149
    [4] Back
    [0] Exit
Enter a choice: 1

        *** Go+99 Promo ***
-> Get 8 GB for all sites + 8GB
    [1] Subscribe
    [2] Exit
Enter a choice: 1

You are now subscribed to Go+99
```

## Save, Run, and Submit

1. Run the program in your IDE and try valid and invalid inputs.
2. Push your work to GitHub using `git add`, `git commit`, and `git push`.
3. Submit the main GitHub repository URL in CodeGo.

This activity will be manually checked by your instructor. Be ready to explain how your methods, `switch` statements, input-validation loop, and main-menu loop work.
