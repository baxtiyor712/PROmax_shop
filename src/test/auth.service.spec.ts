import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../auth/auth.service';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';
import { Model } from 'mongoose';

// Mock functions
const mockUser = {
  _id: '123',
  fullname: 'John Doe',
  email: 'test@example.com',
  password: 'hashedPassword123',
  verificationCode: '123456',
  isVerified: false,
  role: 'user',
  save: jest.fn().mockResolvedValue(true),
};

const mockUserModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  updateOne: jest.fn(),
  mockConstructor: jest.fn().mockImplementation(() => mockUser),
};
const mockJwtService = {
  sign: jest.fn(),
};

jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({
    sendMail: jest.fn().mockResolvedValue(true),
  })),
}));

describe('AuthService', () => {
  let authService: AuthService;
  let userModel: any;
  let jwtService: JwtService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getModelToken('User'),
          useValue: mockUserModel,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    userModel = module.get(getModelToken('User'));
    jwtService = module.get<JwtService>(JwtService);

    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should return error if user already exists', async () => {
      const userData = {
        fullname: 'John Doe',
        email: 'test@example.com',
        password: 'password123',
      };

      userModel.findOne.mockResolvedValue(mockUser);

      const result = await authService.register(userData);

      expect(result).toEqual({ message: 'User already registered' });
      expect(userModel.findOne).toHaveBeenCalledWith({
        email: userData.email,
      });
    });

    it('should register new user and send verification email', async () => {
      const userData = {
        fullname: 'John Doe',
        email: 'aaa@example.com',
        password: 'password4444',
      };

      userModel.findOne.mockResolvedValue(null);
      
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword123');
      
      const mockSave = jest.fn().mockResolvedValue({
        _id: '123',
        ...userData,
        password: 'hashedPassword123',
        verificationCode: '123456',
        isVerified: false,
      });
      
      userModel.mockReturnValue = jest.fn().mockImplementation(() => ({
        save: mockSave,
      }));

      jest.spyOn(global.Math, 'random').mockReturnValue(0.5);

      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        GA: 'aaa@gmail.com',
        GOOGLE_APP_KEY: 'test-key',
      };

      const result = await authService.register(userData);

      expect(bcrypt.hash).toHaveBeenCalledWith(userData.password, 10);
      expect(nodemailer.createTransport).toHaveBeenCalled();
      expect(result).toEqual({
        message: 'Check your email for verification code ✅',
      });

      process.env = originalEnv;
      jest.spyOn(global.Math, 'random').mockRestore();
    });
  });

  describe('verifyEmail', () => {
    it('should return error if user not found', async () => {
      const verifyData = {
        email: 'aaa@example.com',
        code: '123456',
      };

      userModel.findOne.mockResolvedValue(null);

      const result = await authService.verifyEmail(verifyData);

      expect(result).toEqual({ message: 'User not found' });
    });

    it('should return error if user already verified', async () => {
      const verifyData = {
        email: 'test@example.com',
        code: '123456',
      };

      userModel.findOne.mockResolvedValue({
        ...mockUser,
        isVerified: true,
      });

      const result = await authService.verifyEmail(verifyData);

      expect(result).toEqual({ message: 'User already verified' });
    });

    it('should return error for invalid code', async () => {
      const verifyData = {
        email: 'test@example.com',
        code: 'wrongcode',
      };

      userModel.findOne.mockResolvedValue({
        ...mockUser,
        isVerified: false,
        verificationCode: '123456',
        save: jest.fn(),
      });

      const result = await authService.verifyEmail(verifyData);

      expect(result).toEqual({ message: 'Invalid code' });
    });

    it('should verify email successfully', async () => {
      const verifyData = {
        email: 'test@example.com',
        code: '123456',
      };

      const saveMock = jest.fn().mockResolvedValue(true);
      const mockUserInstance = {
        email: 'test@example.com',
        isVerified: false,
        verificationCode: '123456',
        save: saveMock,
      };

      userModel.findOne.mockResolvedValue(mockUserInstance);

      const result = await authService.verifyEmail(verifyData);

      expect(mockUserInstance.isVerified).toBe(true);
      expect(mockUserInstance.verificationCode).toBeUndefined();
      expect(saveMock).toHaveBeenCalled();
      expect(result).toEqual({ message: 'Account verified✅' });
    });
  });

  describe('login', () => {
    it('should return error if user not found', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      userModel.findOne.mockResolvedValue(null);

      const result = await authService.login(loginData);

      expect(result).toEqual({ message: 'User not found' });
    });

    it('should return error for incorrect password', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      userModel.findOne.mockResolvedValue(mockUser);

      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await authService.login(loginData);

      expect(result).toEqual({ message: 'Incorrect password' });
    });

    it('should return error if email not verified', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      userModel.findOne.mockResolvedValue({
        ...mockUser,
        isVerified: false,
      });

      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await authService.login(loginData);

      expect(result).toEqual({ message: 'Please verify your email first' });
    });

    it('should login successfully and return token', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      const verifiedUser = {
        ...mockUser,
        isVerified: true,
      };

      userModel.findOne.mockResolvedValue(verifiedUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (jwtService.sign as jest.Mock).mockReturnValue('jwt-token-123');

      // Mock process.env
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        JWT_SECRET: 'test-secret',
      };

      const result = await authService.login(loginData);

      expect(jwtService.sign).toHaveBeenCalledWith(
        { id: verifiedUser._id, fullname: verifiedUser.fullname, role: verifiedUser.role },
        { secret: 'test-secret' },
      );
      expect(result).toEqual({
        token: 'jwt-token-123',
        message: 'Login✅',
        cookie: {
          name: 'token',
          value: 'jwt-token-123',
          options: { httpOnly: true, maxAge: 15 * 60 * 1000 },
        },
      });

      // Restore
      process.env = originalEnv;
    });
  });

  describe('forgotPassword', () => {
    it('should return error if user not found', async () => {
      const forgotData = {
        email: 'test@example.com',
      };

      userModel.findOne.mockResolvedValue(null);

      const result = await authService.forgotPassword(forgotData);

      expect(result).toEqual({ message: 'User not found' });
    });

    it('should send verification code for forgot password', async () => {
      const forgotData = {
        email: 'test@example.com',
      };

      userModel.findOne.mockResolvedValue(mockUser);
      userModel.updateOne.mockResolvedValue({ modifiedCount: 1 });

      // Mock Math.random for verification code
      jest.spyOn(global.Math, 'random').mockReturnValue(0.5);

      const result = await authService.forgotPassword(forgotData);

      expect(userModel.updateOne).toHaveBeenCalled();
      expect(nodemailer.createTransport).toHaveBeenCalled();
      expect(result).toEqual({ message: 'verification code sent your gmail!' });

      // Restore
      jest.spyOn(global.Math, 'random').mockRestore();
    });
  });

  describe('forgotPasswordNewPassword', () => {
    it('should return error if user not found', async () => {
      const data = {
        email: 'test@example.com',
        code: '123456',
        newPassword: 'newpass123',
        confirmPassword: 'newpass123',
      };

      userModel.findOne.mockResolvedValue(null);

      const result = await authService.forgotPasswordNewPassword(data);

      expect(result).toEqual({ message: 'User not found' });
    });

    it('should return error for invalid code', async () => {
      const data = {
        email: 'test@example.com',
        code: 'wrongcode',
        newPassword: 'newpass123',
        confirmPassword: 'newpass123',
      };

      userModel.findOne.mockResolvedValue({
        ...mockUser,
        verificationCode: '123456',
      });

      const result = await authService.forgotPasswordNewPassword(data);

      expect(result).toEqual({ message: 'Invalid code' });
    });

    it('should return error if passwords dont match', async () => {
      const data = {
        email: 'test@example.com',
        code: '123456',
        newPassword: 'newpass123',
        confirmPassword: 'differentpass',
      };

      userModel.findOne.mockResolvedValue({
        ...mockUser,
        verificationCode: '123456',
      });

      const result = await authService.forgotPasswordNewPassword(data);

      expect(result).toEqual({
        message: 'newPassword and confirmPassword not same❌',
      });
    });

    it('should update password successfully', async () => {
      const data = {
        email: 'test@example.com',
        code: '123456',
        newPassword: 'newpass123',
        confirmPassword: 'newpass123',
      };

      userModel.findOne.mockResolvedValue({
        ...mockUser,
        verificationCode: '123456',
      });
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedNewPassword123');
      userModel.updateOne.mockResolvedValue({ modifiedCount: 1 });

      const result = await authService.forgotPasswordNewPassword(data);

      expect(bcrypt.hash).toHaveBeenCalledWith(data.newPassword, 10);
      expect(userModel.updateOne).toHaveBeenCalledWith(
        { email: data.email },
        { password: 'hashedNewPassword123', verificationCode: null },
      );
      expect(result).toEqual({
        message: 'newPassword succesfully changed☑️',
      });
    });
  });

  describe('changePassword', () => {
    it('should throw error if user not found', async () => {
      const userId = '123';
      const passwordData = {
        currentPassword: 'oldpass123',
        newPassword: 'newpass123',
        confirmPassword: 'newpass123',
      };

      userModel.findById.mockResolvedValue(null);

      await expect(
        authService.changePassword(userId, passwordData),
      ).rejects.toThrow('User not found');
    });

    it('should return error for invalid current password', async () => {
      const userId = '123';
      const passwordData = {
        currentPassword: 'wrongpass',
        newPassword: 'newpass123',
        confirmPassword: 'newpass123',
      };

      userModel.findById.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await authService.changePassword(userId, passwordData);

      expect(result).toEqual({ message: 'Current password is valid' });
    });

    it('should return error if passwords dont match', async () => {
      const userId = '123';
      const passwordData = {
        currentPassword: 'oldpass123',
        newPassword: 'newpass123',
        confirmPassword: 'differentpass',
      };

      userModel.findById.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await authService.changePassword(userId, passwordData);

      expect(result).toEqual({
        message: 'newPassword and confirmPassword not same',
      });
    });

    it('should change password successfully', async () => {
  const userId = '123';
  const passwordData = {
    currentPassword: 'oldpass123',
    newPassword: 'newpass123',
    confirmPassword: 'newpass123',
  };

  const saveMock = jest.fn().mockResolvedValue(true);
  const userInstance = {
    ...mockUser,
    password: 'hashedOldPassword123', // Bu yerda eski hashed password bo'lishi kerak
    save: saveMock,
  };

  userModel.findById.mockResolvedValue(userInstance);
  (bcrypt.compare as jest.Mock).mockResolvedValue(true);
  (bcrypt.hash as jest.Mock).mockResolvedValue('hashedNewPassword123');

  const result = await authService.changePassword(userId, passwordData);

  expect(bcrypt.compare).toHaveBeenCalledWith(
    passwordData.currentPassword, // 'oldpass123'
    userInstance.password, // 'hashedOldPassword123'
  );
  expect(bcrypt.hash).toHaveBeenCalledWith(passwordData.newPassword, 10);
  expect(saveMock).toHaveBeenCalled();
  expect(result).toEqual({
    message: 'change password succesfully changed✏️',
  });
});
  });
});