
import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  CircularProgress
} from '@mui/material';
import { auth, RecaptchaVerifier } from '../firebase';
import { signInWithEmailAndPassword, signInWithPhoneNumber, onAuthStateChanged } from "firebase/auth";
import { NotificationContext } from '../context/NotificationContext';

const LoginPage = () => {
  const navigate = useNavigate();
  const { showNotification } = useContext(NotificationContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const generateRecaptcha = () => {
    if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
            'size': 'invisible',
            'callback': (response) => {
                // reCAPTCHA solved, allow signInWithPhoneNumber.
            }
        });
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    generateRecaptcha();
    const appVerifier = window.recaptchaVerifier;
    try {
      const result = await signInWithPhoneNumber(auth, `+${phone}`, appVerifier);
      setConfirmationResult(result);
      setOtpSent(true);
      showNotification('OTP sent successfully!', 'success');
    } catch (error) {
      console.error('Error sending OTP: ', error);
      showNotification('Error sending OTP. Please try again.', 'error');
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
            if (user.email === 'admin@gmail.com') {
                navigate('/admin');
            } else {
                navigate('/user');
            }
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

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      if (user.email === 'admin@gmail.com') {
        navigate('/admin');
      } else {
        navigate('/user');
      }
      showNotification('Login successful!', 'success');
    } catch (error) {
      console.error('Error signing in: ', error);
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="sm">
      <Paper elevation={6} sx={{ mt: 8, p: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', borderRadius: 2 }}>
        <Typography component="h1" variant="h5">Login</Typography>
        <Box component="form" onSubmit={handleEmailLogin} sx={{ mt: 1 }}>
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
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="password"
            label="Password"
            type="password"
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Sign In with Email'}
          </Button>
        </Box>

        <Typography variant="body2" sx={{ mt: 2 }}>OR</Typography>

        {!otpSent ? (
            <Box component="form" onSubmit={handleSendOtp} sx={{ mt: 1 }}>
            <TextField
                margin="normal"
                required
                fullWidth
                id="phone"
                label="Phone Number (e.g., 91xxxxxxxxxx)"
                name="phone"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
            />
            <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, mb: 2 }}
                disabled={loading}
            >
                {loading ? <CircularProgress size={24} /> : 'Send OTP'}
            </Button>
            </Box>
        ) : (
            <Box component="form" onSubmit={handleVerifyOtp} sx={{ mt: 1 }}>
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
            <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, mb: 2 }}
                disabled={loading}
            >
                {loading ? <CircularProgress size={24} /> : 'Verify OTP & Login'}
            </Button>
            </Box>
        )}
        <div id="recaptcha-container"></div>
      </Paper>
    </Container>
  );
};

export default LoginPage;
