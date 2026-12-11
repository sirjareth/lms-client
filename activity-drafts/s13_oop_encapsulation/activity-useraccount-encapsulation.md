# Activity: UserAccount — Encapsulation, Constructor, and `toString()`

## Objective

Create a Java user-account program that applies encapsulation, validates an email and password, uses a parameterized constructor, and displays account information through an overridden `toString()` method.

## Setup

1. In your IDE, create a package named `s13` with a subpackage named `activity` (matching `com.joysistvi.s13.activity`).
2. Inside the `activity` package, create a class named `UserAccount` in `UserAccount.java`.
3. Inside the same package, create a class named `Main` in `Main.java`.
4. Add the `main` method to the `Main` class. This is the program's entry point.

> **Note:** Make sure the package name is `com.joysistvi.s13.activity` and the class containing `main()` is named `Main`, with matching filename and capitalization.

Your project should contain these files:

```text
src/main/java/com/joysistvi/s13/activity/UserAccount.java
src/main/java/com/joysistvi/s13/activity/Main.java
```

## Part 1: Create the `UserAccount` Class

Add the following private data members:

- `firstName`
- `middleName`
- `lastName`
- `address`
- `email`
- `password`

Provide a getter and setter for every data member.

### Simple Validation Rules

Apply these rules in the setters:

- **Email:** Accept the value if it contains `@`. Otherwise, display `Invalid email format.` and leave the email field unset (`null`).
- **Password:** Accept the value only if its length is greater than `8` characters. Otherwise, display `Password must be longer than 8 characters.` and leave the password field unset (`null`).

### Parameterized Constructor

Add a parameterized constructor that accepts all six values in this order:

```text
firstName, middleName, lastName, address, email, password
```

Use `this` in the constructor. Call the setters from the constructor so the validation rules are applied when the object is created.

### Override `toString()`

Override `toString()` using `@Override`. It must return the account information in this format:

```text
=== Account Details ===
Full Name: Juan Santos Dela Cruz
Email: juan@email.com
Address: Malabon City
```

**Do not include the password in the output.**

## Part 2: Create the `Main` Class

In `Main.main()`:

1. Use `Scanner` to ask the user for all six values.
2. Create a `UserAccount` object by passing the six values to its parameterized constructor.
3. Display the account by printing the object:

```java
System.out.println(account);
```

Do not manually print each field from `Main`, and do not display the password.

## Sample Run

```text
*** User Registration ***
Please enter the details below:

Enter first name: Juan
Enter middle name: Santos
Enter last name: Dela Cruz
Enter address: Malabon City
Enter email: juan@email.com
Enter password: Secret123

=== Account Details ===
Full Name: Juan Santos Dela Cruz
Email: juan@email.com
Address: Malabon City
```

## Sample Run with Invalid Values

An invalid email or password is not stored, so its getter returns `null`. The password is never printed.

```text
*** User Registration ***
Please enter the details below:

Enter first name: Juan
Enter middle name: Santos
Enter last name: Dela Cruz
Enter address: Malabon City
Enter email: abc
Enter password: short
Invalid email format.
Password must be longer than 8 characters.

=== Account Details ===
Full Name: Juan Santos Dela Cruz
Email: null
Address: Malabon City
```

## Save, Run, and Submit

1. Run the `Main` class in your IDE. Try valid and invalid email/password values.
2. Push both source files to GitHub using `git add`, `git commit`, and `git push`.
3. Submit the main GitHub repository URL in CodeGo.

Be prepared to explain encapsulation, how the constructor applies validation, how `toString()` formats the account details, and why the password is excluded.
