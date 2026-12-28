import jwt from 'jsonwebtoken';

export const generateAccessToken = (userId, sessionVersion = 0) => {
  return jwt.sign(
    { id: userId, sessionVersion },
    process.env.JWT_ACCESS_SECRET || 'fallback_access_secret_1234567890',
    { expiresIn: '15m' }
  );
};

export const generateAdminAccessToken = (adminId) => jwt.sign(
  { id: adminId, tokenType: 'admin' },
  process.env.JWT_ACCESS_SECRET || 'fallback_access_secret_1234567890',
  { expiresIn: '15m' }
);

export const generateRefreshToken = (userId, tokenType = 'customer', sessionVersion = 0) => {
  return jwt.sign(
    { id: userId, tokenType, sessionVersion },
    process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret_1234567890',
    { expiresIn: '7d' }
  );
};

const refreshCookieOptions = () => ({
  expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
});

export const sendTokenResponse = (user, statusCode, res) => {
  const accessToken = generateAccessToken(user._id, user.sessionVersion);
  const refreshToken = generateRefreshToken(user._id, 'customer', user.sessionVersion);

  // Remove password and other secrets before sending response
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.resetPasswordToken;
  delete userObj.resetPasswordExpire;

  res.status(statusCode)
    .cookie('refreshToken', refreshToken, refreshCookieOptions())
    .json({
      success: true,
      accessToken,
      user: userObj,
    });
};

export const sendAdminTokenResponse = (admin, statusCode, res) => {
  const user = admin.toObject();
  delete user.password;
  const refreshToken = generateRefreshToken(admin.id, 'admin');
  res.status(statusCode)
    .cookie('adminRefreshToken', refreshToken, refreshCookieOptions())
    .json({
      success: true,
      accessToken: generateAdminAccessToken(admin.id),
      user,
    });
};
