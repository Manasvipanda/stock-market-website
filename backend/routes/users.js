const express = require('express');
const router = express.Router();
console.log('Users router loaded');  // Added log to confirm router load
const UserController = require('../controllers/UserController');
const auth = require('../middleware/auth');

// @route   POST /api/users/register
// @desc    Register user
// @access  Public
router.post('/register', UserController.registerUser);

// @route   POST /api/users/login
// @desc    Login user
// @access  Public
router.post('/login', (req, res, next) => {
  console.log('Login route hit');
  UserController.loginUser(req, res, next);
});

// @route   GET /api/users/me
// @desc    Get user data
// @access  Private
router.get('/me', auth, UserController.getUser);

// @route   PUT /api/users/update
// @desc    Update user profile
// @access  Private
router.put('/update', auth, UserController.updateUser);

// @route   DELETE /api/users/delete
// @desc    Delete user account
// @access  Private
router.delete('/delete', auth, UserController.deleteUser);

// @route   GET /api/users/profile/:userId
// @desc    Get user profile with virtual budget
// @access  Public (for trading functionality)
router.get('/profile/:userId', UserController.getUserProfile);

module.exports = router;
