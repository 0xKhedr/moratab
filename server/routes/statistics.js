import { Router } from 'express';
import { statisticsController } from '../controllers/index.js';

const statisticsRouter = Router();

// Get statistics for a unit
statisticsRouter.get('/unit/:unitId', statisticsController.getUnitStatistics);

export default statisticsRouter;
