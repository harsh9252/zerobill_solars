import UserModel from '../models/userModel.js';
import { AuthView } from '../views/authView.js';

class UserController {
  // Update Profile Information
  static async updateProfile(req, res) {
    try {
      const userId = req.user.id;
      const {
        full_name,
        company_name,
        contact_person,
        gst_number,
        pan_number,
        address,
        city,
        state,
        pincode,
        avatar_url,
        role,
        profile_type,
        email
      } = req.body;

      // Update users table
      const userUpdates = {};
      if (role) userUpdates.role = role;
      if (profile_type) userUpdates.profile_type = profile_type;
      if (email) userUpdates.email = email;

      if (Object.keys(userUpdates).length > 0) {
        await UserModel.updateUser(userId, userUpdates);
      }

      // Update user_profiles table
      await UserModel.updateProfile(userId, {
        full_name,
        company_name,
        contact_person,
        gst_number,
        pan_number,
        address,
        city,
        state,
        pincode,
        avatar_url
      });

      const updatedUser = await UserModel.findById(userId);
      return AuthView.success(res, 'Profile updated successfully.', { user: updatedUser });
    } catch (error) {
      console.error('Update profile error:', error);
      if (error.code === 'ER_DUP_ENTRY') {
        return AuthView.error(res, 'Email address is already in use by another account.', error.message, 400);
      }
      return AuthView.error(res, 'Failed to update profile.', error.message, 500);
    }
  }

  // Save / Update Bank Account Details
  static async saveBankAccount(req, res) {
    try {
      const userId = req.user.id;
      const { bankAccountNumber, accountHolderName, ifscCode, bankName, branchName } = req.body;

      if (!bankAccountNumber || !accountHolderName || !ifscCode || !bankName) {
        return AuthView.error(res, 'Bank account number, holder name, IFSC, and bank name are required.', null, 400);
      }

      await UserModel.saveBankAccount(userId, {
        accountHolderName,
        accountNumber: bankAccountNumber,
        ifscCode,
        bankName,
        branchName
      });

      const bankDetails = await UserModel.getBankAccount(userId);
      return AuthView.success(res, 'Bank account details saved successfully.', { bankDetails });
    } catch (error) {
      console.error('Save bank account error:', error);
      return AuthView.error(res, 'Failed to save bank account details.', error.message, 500);
    }
  }

  // Get Bank Account Details
  static async getBankAccount(req, res) {
    try {
      const userId = req.user.id;
      const bankDetails = await UserModel.getBankAccount(userId);
      return AuthView.success(res, 'Bank account details retrieved.', { bankDetails });
    } catch (error) {
      console.error('Get bank account error:', error);
      return AuthView.error(res, 'Failed to get bank account details.', error.message, 500);
    }
  }

  // Save / Update KYC and Documentation Status
  static async saveKyc(req, res) {
    try {
      const userId = req.user.id;
      const { gst_number, pan_number, avatar_url, certifications, work_photos } = req.body;

      const profileUpdates = {};
      if (gst_number) profileUpdates.gst_number = gst_number;
      if (pan_number) profileUpdates.pan_number = pan_number;
      if (avatar_url) profileUpdates.avatar_url = avatar_url;

      if (Object.keys(profileUpdates).length > 0) {
        await UserModel.updateProfile(userId, profileUpdates);
      }

      const updatedUser = await UserModel.findById(userId);
      return AuthView.success(res, 'KYC information submitted successfully.', {
        user: updatedUser,
        kycStatus: 'submitted',
        certifications: certifications || null,
        workPhotos: work_photos || []
      });
    } catch (error) {
      console.error('Save KYC error:', error);
      return AuthView.error(res, 'Failed to submit KYC details.', error.message, 500);
    }
  }
}

export default UserController;
