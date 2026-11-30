export const ACTION_PLAN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "updatedSlots",
    "steps",
    "speakText",
    "needsConfirmation",
    "globalCommand"
  ],
  properties: {
    updatedSlots: {
      type: "object",
      additionalProperties: false,
      required: [
        "from",
        "to",
        "date",
        "trainNo",
        "trainName",
        "travelClass",
        "quota",
        "concessionActive",
        "companion"
      ],
      properties: {
        from: { type: ["string", "null"] },
        to: { type: ["string", "null"] },
        date: { type: ["string", "null"] },
        trainNo: { type: ["string", "null"] },
        trainName: { type: ["string", "null"] },
        travelClass: {
          type: ["string", "null"],
          enum: ["SL", "3E", "3A", "2A", "1A", "CC", "EC", "2S", null]
        },
        quota: { type: "string", enum: ["HP", "GN", "TQ"] },
        concessionActive: { type: "boolean" },
        companion: { type: ["string", "null"] }
      }
    },
    steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["action", "label", "field", "value"],
        properties: {
          action: {
            type: "string",
            enum: [
              "DISMISS_POPUP",
              "FILL_SEARCH",
              "SEARCH_TRAINS",
              "SELECT_TRAIN_CLASS",
              "ASK_CLARIFICATION",
              "REQUEST_QUOTA_FALLBACK",
              "APPLY_QUOTA_CHANGE",
              "ASK_CONFIRMATION",
              "OPEN_PASSENGER_SCREEN",
              "AUTOFILL_PASSENGER_VAULT",
              "GENERATE_CAPTCHA",
              "VERIFY_CAPTCHA",
              "HANDOFF_UPI_PAYMENT",
              "OPEN_TYPED_FALLBACK",
              "RESET_BOOKING",
              "GO_BACK",
              "SPEAK_ONLY"
            ]
          },
          label: { type: "string" },
          field: { type: ["string", "null"] },
          value: { type: ["string", "null"] }
        }
      }
    },
    speakText: { type: "string" },
    needsConfirmation: { type: "boolean" },
    globalCommand: {
      type: ["string", "null"],
      enum: ["REPEAT", "GO_BACK", "START_OVER", "CANCEL", "SLOWER", "HELP", null]
    }
  }
} as const;
