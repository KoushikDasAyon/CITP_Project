// Business rules for input, checked in the browser BEFORE a request is sent (error prevention).
// The backend checks the same rules again - the browser check only gives faster feedback.
export interface RegistrationInput { username: string; email: string; password: string }

export function validateEmail(email: string): string[] {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? [] : ['Enter a valid e-mail address.'];
}

export function validateRegistration(input: RegistrationInput): string[] {
  const problems: string[] = [];
  const name = input.username.trim();
  if (name.length < 3 || name.length > 50) problems.push('The user name must have 3 to 50 characters.');
  problems.push(...validateEmail(input.email));
  if (input.password.length < 8) problems.push('The password must have at least 8 characters.');
  return problems;
}
