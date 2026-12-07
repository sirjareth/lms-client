# Activity: Grades Average Report Generator (Multidimensional Array)

## Objective

Create a Java console program that reads student grades, stores them in arrays, calculates each student's average, and displays a Grades Report.

## Setup

Create a Java file named `GradesAverageReport_Activity.java` in the package `com.joysistvi.s09.activity`.

The file must contain a public class named `GradesAverageReport_Activity` and a `main` method.

## Requirements

1. Ask the user to enter the number of students and the number of subjects. Both counts must determine the sizes of the arrays; do not assume the counts will always be the same.
2. Ask for and store the name of every subject.
3. For each student, ask for and store the student's name and one grade for every subject.
4. Store grades in a two-dimensional array with one row per student and one column per subject. The program must work with different student and subject counts entered at runtime.
5. Calculate each student's average using only the grades in that student's row. Display each average with exactly two digits after the decimal point.
6. Display a **Grades Report** table containing each student's name, every subject's name and grade, and the student's average.

You may choose your own variable names, prompts, table borders, and spacing. Use the values entered by the user; do not hard-code the sample students, subjects, or grades.

## Stretch Goal: Add Table Borders

Add borders around the Grades Report table using characters such as `+`, `-`, and `|`. This formatting is optional and is not part of the automated checks. The checker accepts the report with or without borders.

## Sample Run

This example uses four students and five subjects. Your prompts and spacing may differ, but the report must show the entered names, grades, and correct averages. The borders below are optional; a plain table is also acceptable and the checker does not grade border formatting.

```text
Enter number of students: 4
Enter number of subjects: 5

Enter subject names:
Subject 1: Math
Subject 2: English
Subject 3: Science
Subject 4: History
Subject 5: Programming

Name of Student 1: Aira
Enter grades for each subject:
Math: 80
English: 85
Science: 90
History: 95
Programming: 100

Name of Student 2: Ben
Enter grades for each subject:
Math: 70
English: 75
Science: 80
History: 85
Programming: 90

Name of Student 3: Carla
Enter grades for each subject:
Math: 100
English: 90
Science: 80
History: 70
Programming: 60

Name of Student 4: Diego
Enter grades for each subject:
Math: 65
English: 70
Science: 75
History: 80
Programming: 85

Grades Report
+---------+------+---------+---------+---------+-------------+---------+
| Student | Math | English | Science | History | Programming | Average |
+---------+------+---------+---------+---------+-------------+---------+
| Aira    | 80   | 85      | 90      | 95      | 100         | 90.00   |
| Ben     | 70   | 75      | 80      | 85      | 90          | 80.00   |
| Carla   | 100  | 90      | 80      | 70      | 60          | 80.00   |
| Diego   | 65   | 70      | 75      | 80      | 85          | 75.00   |
+---------+------+---------+---------+---------+-------------+---------+
```

## Save, Run, and Submit

Run the program in your IDE with different student and subject counts to confirm that the arrays and report adjust to the entered sizes. Push your work to GitHub and submit the main repository URL in CodeGo.
