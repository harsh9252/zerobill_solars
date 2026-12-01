import RequirementModel from '../models/requirementModel.js';
import { AuthView } from '../views/authView.js';

class RequirementController {
  /**
   * Create a new project requirement
   * POST /api/requirements
   */
  static async createRequirement(req, res) {
    try {
      const userId = req.user.id;
      const {
        projectTitle,
        propertyType = 'residential',
        solutionType = [],
        capacity = null,
        capacityKnown = 'yes',
        location,
        additionalNotes = null,
        sitePhotos = []
      } = req.body;

      if (!projectTitle || !location) {
        return AuthView.error(res, 'Project title and location are required.', null, 400);
      }

      // Generate unique Project Code (e.g., ZBE-48912)
      const projectCode = 'ZBE-' + Math.floor(10000 + Math.random() * 90000);

      const requirementId = await RequirementModel.create({
        userId,
        projectCode,
        projectTitle,
        propertyType,
        solutionType,
        capacity,
        capacityKnown,
        location,
        additionalNotes,
        sitePhotos
      });

      const requirement = await RequirementModel.findByCode(projectCode);

      return AuthView.success(res, 'Project requirement posted successfully.', {
        requirement
      }, 201);
    } catch (error) {
      console.error('Create requirement error:', error);
      return AuthView.error(res, 'Failed to post project requirement.', error.message, 500);
    }
  }

  /**
   * Get all requirements for currently authenticated user
   * GET /api/requirements
   */
  static async getMyRequirements(req, res) {
    try {
      const userId = req.user.id;
      const requirements = await RequirementModel.findByUserId(userId);
      return AuthView.success(res, 'Requirements retrieved successfully.', {
        requirements
      });
    } catch (error) {
      console.error('Get requirements error:', error);
      return AuthView.error(res, 'Failed to retrieve requirements.', error.message, 500);
    }
  }
}

export default RequirementController;
