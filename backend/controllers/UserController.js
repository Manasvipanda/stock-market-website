const User = require('../models/User');
const jwt = require('jsonwebtoken');

// @desc    Register a new user
// @route   POST /api/users/register
// @access  Public
const registerUser = async (req, res) => {
  const { username, email, password } = req.body;

  try {
    // Check if user already exists
    let user = await User.findOne({ $or: [{ email }, { username }] });
    if (user) {
      return res.status(400).json({ message: 'User already exists with this email or username' });
    }

    // Create new user (password will be hashed by the User model pre-save hook)
    user = new User({
      username,
      email,
      password
    });

    // Save user to database
    await user.save();

    // Create JWT token
    const payload = {
      user: {
        id: user.id
      }
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || 'secret', {
      expiresIn: '7d'
    });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Login user
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res) => {
  console.log('LoginUser controller called');  // Added log to confirm controller hit
  const { email, password } = req.body;
  console.log('Login attempt for email:', email);
  console.log('Request body:', req.body);

  try {
    // Check if user exists
    let user = await User.findOne({ email });
    console.log('User found:', user ? 'Yes' : 'No');
    if (!user) {
      console.log('User not found for email:', email);
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    console.log('Stored password hash:', user.password);
    console.log('Attempting password comparison with:', password);

    // Compare password
    const isMatch = await user.comparePassword(password);
    console.log('Password match result:', isMatch);
    if (!isMatch) {
      console.log('Password does not match');
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create JWT token
    const payload = {
      user: {
        id: user.id
      }
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || 'secret', {
      expiresIn: '7d'
    });

    res.json({
      message: 'User logged in successfully',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user data
// @route   GET /api/users/me
// @access  Private
const getUser = async (req, res) => {
  try {
    console.log('req.user after token verification:', req.user);
    
    // Get user from database excluding password
    const user = await User.findById(req.user.id).select('-password');
    console.log('User fetched from database:', user);
    
    if (!user) {
      console.log('User not found with ID:', req.user.id);
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        date: user.date,
        createdAt: user.date
      }
    });
  } catch (err) {
    console.error('Error in getUser:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete user account
// @route   DELETE /api/users/delete
// @access  Private
const deleteUser = async (req, res) => {
  try {
    // Find user by ID from the auth token
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete the user
    await User.findByIdAndDelete(req.user.id);

    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    console.error('Error deleting user:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/update
// @access  Private
const updateUser = async (req, res) => {
  try {
    const { username, firstName, lastName } = req.body;
    
    // Find user by ID from the auth token
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields if provided
    if (username !== undefined) user.username = username;
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;

    // Save updated user
    await user.save();

    // Return updated user data (excluding password)
    res.json({
      user: {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        date: user.date
      }
    });
  } catch (err) {
    console.error('Error updating user:', err.message);
    
    // Handle duplicate username error
    if (err.code === 11000 && err.keyPattern?.username) {
      return res.status(400).json({ message: 'Username already taken' });
    }
    
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user profile with virtual budget
// @route   GET /api/users/profile/:userId
// @access  Public (for trading functionality)
const getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    console.log('getUserProfile called with userId:', userId);
    
    let user;
    // Check if userId is an email or ObjectId
    if (userId.includes('@')) {
      user = await User.findOne({ email: userId });
    } else {
      user = await User.findById(userId);
    }
    
    if (!user) {
      console.log('User not found for profile:', userId);
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      virtualBudget: user.virtualBudget,
      date: user.date
    });
  } catch (err) {
    console.error('Error in getUserProfile:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUser,
  deleteUser,
  updateUser,
  getUserProfile
};
