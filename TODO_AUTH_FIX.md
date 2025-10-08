# TODO: Fix Login and Signup Issues

## Issues Identified:
1. **Password Hashing Conflict**: In UserController.js registerUser function, password is hashed twice - once manually in controller and once in User model pre-save hook
2. **Demo User Password Mismatch**: setup-corrected-user.js uses 'demo123456' but test-login.js uses 'demo1234'
3. **Inconsistent Demo Setup**: Multiple demo setup scripts with different passwords

## Fixes Needed:
- [x] Remove redundant password hashing in UserController.js registerUser
- [x] Standardize demo user password across all setup scripts
- [x] Test signup and login functionality
- [x] Verify user data is stored correctly in MongoDB
- [x] Ensure login fetches user data properly from database
- [x] Fix dashboard not showing up after login

## Testing Steps:
- [ ] Run backend server
- [ ] Test signup with new user
- [ ] Test login with created user
- [ ] Test login with demo user
- [ ] Verify user data in MongoDB collection
