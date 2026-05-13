const Joi = require('joi');

/**
 * Generic request body validator using Joi schemas.
 * Usage: router.post('/route', validate(schema), handler)
 */
function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map((d) => d.message),
      });
    }
    req.body = value;
    next();
  };
}

// ── Reusable Joi schemas ──────────────────────────────────────────────────────

const healthSyncSchema = Joi.object({
  deviceInfo: Joi.object({
    model: Joi.string().required(),         // e.g. "Pixel 9 XL"
    watchModel: Joi.string().optional(),    // e.g. "Samsung Galaxy Watch 6 Classic"
    osVersion: Joi.string().optional(),
    appVersion: Joi.string().optional(),
  }).required(),

  timestamp: Joi.string().isoDate().required(), // ISO 8601 sync time

  metrics: Joi.object({
    steps: Joi.object({
      count: Joi.number().integer().min(0),
      startTime: Joi.string().isoDate(),
      endTime: Joi.string().isoDate(),
    }).optional(),

    heartRate: Joi.array().items(
      Joi.object({
        bpm: Joi.number().min(20).max(300).required(),
        time: Joi.string().isoDate().required(),
        type: Joi.string().valid('resting', 'active', 'max', 'unknown').default('unknown'),
      })
    ).optional(),

    sleep: Joi.object({
      startTime: Joi.string().isoDate().required(),
      endTime: Joi.string().isoDate().required(),
      totalMinutes: Joi.number().min(0),
      stages: Joi.array().items(
        Joi.object({
          stage: Joi.string().valid('awake', 'light', 'deep', 'rem').required(),
          startTime: Joi.string().isoDate().required(),
          endTime: Joi.string().isoDate().required(),
        })
      ).optional(),
    }).optional(),

    calories: Joi.object({
      active: Joi.number().min(0),
      total: Joi.number().min(0),
      startTime: Joi.string().isoDate(),
      endTime: Joi.string().isoDate(),
    }).optional(),

    workouts: Joi.array().items(
      Joi.object({
        type: Joi.string().required(),           // e.g. "running", "cycling"
        startTime: Joi.string().isoDate().required(),
        endTime: Joi.string().isoDate().required(),
        durationMinutes: Joi.number().min(0),
        calories: Joi.number().min(0),
        avgHeartRate: Joi.number().min(20).max(300),
        maxHeartRate: Joi.number().min(20).max(300),
        distance: Joi.number().min(0).optional(), // in meters
      })
    ).optional(),

    bloodOxygen: Joi.array().items(
      Joi.object({
        percentage: Joi.number().min(0).max(100).required(),
        time: Joi.string().isoDate().required(),
      })
    ).optional(),

    stress: Joi.array().items(
      Joi.object({
        level: Joi.number().min(0).max(100).required(),
        time: Joi.string().isoDate().required(),
      })
    ).optional(),

    bodyTemperature: Joi.array().items(
      Joi.object({
        celsius: Joi.number().min(30).max(45).required(),
        time: Joi.string().isoDate().required(),
      })
    ).optional(),
  }).required(),
});

const chatSchema = Joi.object({
  message: Joi.string().min(1).max(2000).required(),
  conversationHistory: Joi.array().items(
    Joi.object({
      role: Joi.string().valid('user', 'model').required(),
      parts: Joi.array().items(Joi.object({ text: Joi.string() })).required(),
    })
  ).max(20).default([]),
  dateRange: Joi.object({
    start: Joi.string().isoDate().required(),
    end: Joi.string().isoDate().required(),
  }).optional(),
});

const insightsSchema = Joi.object({
  date: Joi.string().isoDate().optional(), // defaults to today if omitted
});

const workoutRecommendationSchema = Joi.object({
  goal: Joi.string().valid('weight_loss', 'muscle_gain', 'endurance', 'general_fitness', 'recovery').default('general_fitness'),
  availableMinutes: Joi.number().min(5).max(300).default(45),
});

module.exports = { validate, healthSyncSchema, chatSchema, insightsSchema, workoutRecommendationSchema };
