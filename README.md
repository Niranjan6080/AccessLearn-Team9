# AccessLearn

AccessLearn is a responsive, framework-free learning platform built with HTML5, CSS3 and vanilla JavaScript ES6+. It is designed for static hosting, including GitHub Pages.

## Features

- Course search, category, difficulty and price sorting
- Course details and cart billing with 18% GST
- Demo sign-in and separate local student profiles
- Desktop and mobile student workspace
- Lesson text, bookmarks, text-to-speech controls and reading preferences
- Lesson progress saved in localStorage
- Lesson practice questions and final assessments
- Weekly activity, quiz and lesson analytics
- Completion certificate generation with print support

## Run locally

Open `index.html` directly or serve the folder with VS Code Live Server.

Demo login:

- Username: `student`
- Password: `1234`

Local profiles are created in the Sign In page. They use `1234` as a demo password for profile switching; no password is stored.

## Storage and limitations

- Learning data and cart state use localStorage.
- Login and payment are simulations only.
- No real account authentication, card collection or payment processing is included.
- Certificates are project completion records, not accredited qualifications.
- Clearing browser storage removes local progress.
- Read-aloud availability depends on browser text-to-speech support.

## Project structure

```text
index.html
style.css
app.js
assets/
  course-1.jpg
  course-2.jpg
  course-3.jpg
  course-4.jpg
README.md
```

## Testing

Test in an isolated browser profile at 360px, 768px, 1024px and 1440px widths:

1. Search and filter each course.
2. Add a course to the cart and verify subtotal, GST and total.
3. Sign in and enroll in a course.
4. Complete two of five lessons and verify the progress is exactly 40%.
5. Refresh the page and verify lesson completion remains saved.
6. Complete a final assessment and verify the 70% pass threshold.
7. Verify certificates appear only after lesson and assessment requirements pass.
8. Create a second profile and verify its learning data is separate.

## GitHub Pages

Push the project folder to a GitHub repository, then open **Settings > Pages**, choose **Deploy from a branch**, select the `main` branch and `/ (root)`, and save.
