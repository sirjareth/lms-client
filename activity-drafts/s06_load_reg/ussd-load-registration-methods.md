# Activity: Load Registration Simulator (Java Methods and Loops)

## Overview

Build a Java console application that simulates a mobile network's USSD menu for registering data promos. The user enters a USSD code, navigates through nested menus, and subscribes to a promo or exits.

This activity practices **methods, user input, nested menus, loops, and controlling program flow**. Keep the menu text and the successful sample run consistent with the examples below.

## Setup

1. Create a Java file named `LoadRegistration_Activity.java`.
2. Place it in the package `com.joysistvi.s06.activity`.
3. Create a public class named `LoadRegistration_Activity` with a `main` method.
4. Import `java.util.Scanner`.
5. Declare one `Scanner` that can be used by the methods in the class:

```java
private static final Scanner scanner = new Scanner(System.in);
```

## Method Progression

Separate the program's tasks into methods. Use these method names and responsibilities:

1. `main(String[] args)` — coordinates the program by calling the other methods.
2. `dialUssdCode()` — displays the USSD instructions and keeps asking until the user enters `*143#`.
3. `showMainMenu()` — displays the Load Registration menu, asks for a choice, and returns a valid choice from `1` to `5`.
4. `showPromoMenu(int categoryChoice)` — displays the correct promo list for the selected category, asks for a choice, and returns a valid choice from `1` to `3`.
5. `getPromoName(int categoryChoice, int promoChoice)` — returns the promo name selected from the category and promo choices.
6. `showPromoDetails(String promoName)` — displays the selected promo and the Subscribe/Exit menu. Choice `1` displays the subscription confirmation and ends the program. Choice `2` ends the program immediately.
7. `getInput(String prompt)` — repeatedly asks for input until it can parse a valid integer.

You may add comments to explain what each method does. Keep each method focused on its assigned task.

## Input Helper Method

Add this method to your class. The class-level `scanner` above is required because this method uses it.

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

Use `getInput()` every time you need a number from the user: the main menu choice, promo menu choice, and Subscribe/Exit choice. Do not use `nextInt()` for these choices.

## Requirements

### 1. Dial the USSD Code

- Display: `Dial *143# to access Globe Services`
- Prompt: `Enter USSD Code: `
- Accept only `*143#`.
- If the code is incorrect, display an error and use a loop to ask again until the correct code is entered.

### 2. Main Menu: Load Registration

After a valid code, display the main menu:

```text
* Load Registration *
[1] Go+
[2] Go
[3] GoEXTRA
[4] UNLI 5G
[5] ALLNET
Enter a choice:
```

Use `getInput()` to read the choice. If it is outside `1` to `5`, show an error and ask again until a valid choice is entered.

### 3. Promo Menus (Sub-menus)

Each main-menu choice must display its corresponding promo list. Use `showPromoMenu(int categoryChoice)` to display the correct list:

```text
*** Go+ Promos ***
[1] Go+99
[2] Go+129
[3] Go+149
Enter a choice:
```

```text
*** Go Promos ***
[1] Go50
[2] Go90
[3] Go120
Enter a choice:
```

```text
*** GoEXTRA Promos ***
[1] GoEXTRA99
[2] GoEXTRA129
[3] GoEXTRA149
Enter a choice:
```

```text
*** UNLI 5G Promos ***
[1] UNLI 5G 99
[2] UNLI 5G 149
[3] UNLI 5G 199
Enter a choice:
```

```text
*** ALLNET Promos ***
[1] ALLNET99
[2] ALLNET149
[3] ALLNET199
Enter a choice:
```

Use `getInput()` to read the promo choice. If it is outside `1` to `3`, show an error and ask again until a valid choice is entered.

### 4. Promo Details Menu

Pass the selected promo name to `showPromoDetails(String promoName)`. Display the selected promo name, its details, and the action menu. For Go+99, use the details shown below. The activity does not specify data inclusions for the other promos, so do not invent specific amounts or benefits for them.

```text
*** Go+99 Promo ***
-> Get 8 GB for all sites + 8GB
[1] Subscribe
[2] Exit
Enter a choice:
```

| Choice | Behavior |
|--------|----------|
| `1` Subscribe | Shows `You are now subscribed to <promo name>` and ends the program. |
| `2` Exit | Ends the program immediately. |

Use `getInput()` to read the action choice. If the user enters a number other than `1` or `2`, show an error and ask again.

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
Enter a choice: 1

        *** Go+ Promos ***
    [1] Go+99
    [2] Go+129
    [3] Go+149
Enter a choice: 1

        *** Go+99 Promo ***
-> Get 8 GB for all sites + 8GB
    [1] Subscribe
    [2] Exit
Enter a choice: 1

You are now subscribed to Go+99
```

## Save, Run, and Submit

1. Save and run your program in your IDE. Try valid and invalid USSD codes and menu choices.
2. Push your work to GitHub using `git add`, `git commit`, and `git push`.
3. Submit the main GitHub repository URL in CodeGo.

This activity is manually checked by your trainer. Be prepared to explain how your methods and loops work.
