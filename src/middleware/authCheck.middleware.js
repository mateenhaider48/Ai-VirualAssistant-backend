import express from "express"
import jwt from "jsonwebtoken"

const authCheck = async (req, res, next) => {
  try {
    // 1️⃣ Get access token from cookies
    const accessToken = req.cookies.accessToken;
    // console.log("This is accessToken", accessToken);
    
    
    if (!accessToken) {
      return res.status(401).json({
        message: "Access token missing",
      });
    }

    try {
    
      const decoded = jwt.verify(
        accessToken,
        process.env.JWT_SECRET
      );
     

      req.user = decoded;
  
      return next();
    } catch (err) {
      // 3️⃣ Access token expired → try refresh token
      const refreshToken = req.cookies.refreshToken;

      if (!refreshToken) {
        return res.status(401).json({
          message: "Refresh token missing",
        });
      }

      try {
        // 4️⃣ Verify refresh token
        const decodedRefresh = jwt.verify(
          refreshToken,
          process.env.JWT_REFRESH_SECRET
        );

        // 5️⃣ Create new access token
        const newAccessToken = jwt.sign(
          {
            id: decodedRefresh.id,
            email: decodedRefresh.email,
            role: decodedRefresh.role,
          },
          process.env.JWT_SECRET,
          { expiresIn: "15m" }
        );

        // 6️⃣ Set new access token in cookie
        res.cookie("accessToken", newAccessToken, {
          httpOnly: true,
          secure: false,       // true in production
          sameSite: "lax",
        });

        req.user = decodedRefresh;
        next();
      } catch (err) {
        return res.status(403).json({
          message: "Refresh token expired or invalid",
        });
      }
    }
  } catch (err) {
    return res.status(500).json({
      message: "Authentication failed",
    });
  }
};

const authorized = (...authorizedRoles) => {
  return (req, res, next) => {
    const role = req.user?.role;

    if (!authorizedRoles.includes(role)) {
      return res.status(403).json({
        message: "Forbidden: Access denied!",
      });
    }
    next();
  };
};

export default authCheck
