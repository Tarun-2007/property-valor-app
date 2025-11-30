
import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography,
  Box,
  Paper,
  TextField,
  Button,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
} from '@mui/material';
import { auth, RecaptchaVerifier } from '../firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPhoneNumber,
  onAuthStateChanged,
} from 'firebase/auth';
import { NotificationContext } from '../context/NotificationContext';
import { AuthContext } from '../context/AuthContext';

const AuthPage = () => {
  const navigate = useNavigate();
  const { showNotification } = useContext(NotificationContext);
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('2400030561@kluniversity.in');
  const [password, setPassword] = useState('123456');
  const [confirmPassword, setConfirmPassword] = useState('123456');
  const [role, setRole] = useState('user');
  const [isRegistering, setIsRegistering] = useState(true);
  const [useOtp, setUseOtp] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');

  const clearForm = () => {
    setEmail('2400030561@kluniversity.in');
    setPassword('123456');
    setConfirmPassword('123456');
    setRole('user');
    setPhone('');
    setOtp('');
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setOtpSent(false);
    setConfirmationResult(null);
  };

  const validate = () => {
    let isValid = true;
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');

    if (!useOtp) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setEmailError('Please enter a valid email address.');
            isValid = false;
        }

        if (password.length < 6) {
            setPasswordError('Password must be at least 6 characters long.');
            isValid = false;
        }

        if (isRegistering && password !== confirmPassword) {
            setConfirmPasswordError('Passwords do not match.');
            isValid = false;
        }
    } else {
        if (!phone.match(/^(\d{10})$|^(\d{12})$/)) { // Validates 10-digit or 12-digit (with country code) numbers
            showNotification('Please enter a valid 10-digit phone number or a 12-digit number including the country code (e.g., 91).', 'error');
            isValid = false;
        }
    }

    return isValid;
  };

  const generateRecaptcha = () => {
    if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
            'size': 'invisible',
            'callback': (response) => { /* reCAPTCHA solved */ }
        });
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    generateRecaptcha();
    const appVerifier = window.recaptchaVerifier;

    let phoneNumber = phone;
    if (phone.length === 10) {
        phoneNumber = `91${phone}`;
    }

    try {
      const result = await signInWithPhoneNumber(auth, `+${phoneNumber}`, appVerifier);
      setConfirmationResult(result);
      setOtpSent(true);
      showNotification('OTP sent successfully!', 'success');
    } catch (error) {
      console.error('Error sending OTP: ', error);
      showNotification('Error sending OTP. Please check the phone number and try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await confirmationResult.confirm(otp);
      onAuthStateChanged(auth, (user) => {
          if (user) {
              const userData = { email: user.email || 'Phone User', uid: user.uid, role: 'user' };
              login(userData);
              navigate('/user');
          }
      });
      showNotification('Login successful!', 'success');
    } catch (error) {
      console.error('Error verifying OTP: ', error);
      showNotification('Invalid OTP. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAuthAction = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);

    if (isRegistering) {
      try {
        await createUserWithEmailAndPassword(auth, email, password);
        showNotification('Account created successfully! Please log in.', 'success');
        setIsRegistering(false);
        clearForm();
      } catch (error) {
        if (error.code === 'auth/email-already-in-use') {
          setEmailError('This email is already in use.');
        } else {
          showNotification(error.message, 'error');
        }
      }
    } else {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const userData = {
          email: userCredential.user.email,
          uid: userCredential.user.uid,
          role: role, 
        };
        login(userData);
        showNotification('Logged in successfully!', 'success');
        if (role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/user');
        }
      } catch (error) {
        showNotification('Invalid email or password.', 'error');
      }
    }
    setLoading(false);
  };

  return (
    <Grid container component="main" sx={{ height: '90vh' }}>
      <Grid
        item
        xs={false}
        sm={4}
        md={7}
        sx={{
          backgroundImage: isRegistering
            ? 'url(https://images.pexels.com/photos/2092474/pexels-photo-2092474.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1)'
            : 'url(https://images.pexels.com/photos/1571458/pexels-photo-1571458.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1)',
          backgroundRepeat: 'no-repeat',
          backgroundColor: (t) => t.palette.mode === 'light' ? t.palette.grey[50] : t.palette.grey[900],
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          transition: 'background-image 0.5s ease-in-out',
        }}
      />
      <Grid item xs={12} sm={8} md={5} component={Paper} elevation={6} square>
        <Box
          sx={{
            my: 8,
            mx: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <Typography component="h1" variant="h4" color="primary" gutterBottom>
            {isRegistering ? 'Get Started' : (useOtp ? 'Sign In with OTP' : 'Welcome Back!')}
          </Typography>
          <Typography component="h2" variant="subtitle1" color="text.secondary">
            {isRegistering
              ? 'Join us to get personalized home improvement advice.'
              : 'Sign in to continue to your dashboard.'}
          </Typography>
          
          {useOtp && !isRegistering ? (
            <Box component="form" onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} noValidate sx={{ mt: 3, width: '100%' }}>
              {!otpSent ? (
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="phone"
                  label="Phone Number (e.g., 919876543210)"
                  name="phone"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              ) : (
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="otp"
                  label="Enter OTP"
                  name="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              )}
              <Button type="submit" fullWidth variant="contained" sx={{ mt: 3, mb: 2 }} disabled={loading}>
                {loading ? <CircularProgress size={24} /> : (otpSent ? 'Verify OTP & Login' : 'Send OTP')}
              </Button>
            </Box>
          ) : (
            <Box component="form" onSubmit={handleAuthAction} noValidate sx={{ mt: 3, width: '100%' }}>
              <TextField
                margin="normal"
                required
                fullWidth
                id="email"
                label="Email Address"
                name="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={!!emailError}
                helperText={emailError}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Password"
                type="password"
                id="password"
                autoComplete={isRegistering ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={!!passwordError}
                helperText={passwordError}
              />
              {isRegistering && (
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  name="confirmPassword"
                  label="Confirm Password"
                  type="password"
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={!!confirmPasswordError}
                  helperText={confirmPasswordError}
                />
              )}
              {!isRegistering && (
                <FormControl fullWidth margin="normal">
                  <InputLabel id="role-label">Role</InputLabel>
                  <Select
                    labelId="role-label"
                    id="role"
                    value={role}
                    label="Role"
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <MenuItem value="user">User</MenuItem>
                    <MenuItem value="admin">Admin</MenuItem>
                  </Select>
                </FormControl>
              )}
              <Button type="submit" fullWidth variant="contained" sx={{ mt: 3, mb: 2 }} disabled={loading}>
                {loading ? <CircularProgress size={24} /> : (isRegistering ? 'Sign Up' : 'Sign In')}
              </Button>
            </Box>
          )}

          <Grid container justifyContent="center">
            {!isRegistering && (
                <Button onClick={() => { setUseOtp(!useOtp); clearForm(); }}>
                    {useOtp ? 'Sign In with Email' : 'Sign In with OTP'}
                </Button>
            )}
            <Button onClick={() => { setIsRegistering(!isRegistering); clearForm(); }}>
              {isRegistering ? 'Already have an account? Sign In' : "Don\'t have an account? Sign Up"}
            </Button>
          </Grid>
          <div id="recaptcha-container"></div>
        </Box>
      </Grid>
    </Grid>
  );
};

export default AuthPage;
