import aiApi from "../utils/apiHandler.js";

export const aiApis = {
  _createUser: async (data) => {
    try {
      const response = await aiApi.post("/users/create-in-ai-database", data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _getTopics: async (state, school, grade, subject) => {
    try {
      const response = await aiApi.get(
        `/curriculum/content/${state}/${school}/${grade}/${subject}`
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _searchOrCreateTopic: async (data) => {
    try {
      const response = await aiApi.post(
        "/curriculum/search-or-create-topic",
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _userInput: async (data) => {
    try {
      const response = await aiApi.post("/curriculum/analyze-user-input", data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _generateFlashcards: async (data) => {
    try {
      const response = await aiApi.post(
        "/curriculum/generate-flashcards",
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _generateFlashcardsFast: async (data) => {
    try {
      const response = await aiApi.post(
        "/curriculum/generate-flashcards-fast",
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _getLearningProfile: async (userId) => {
    try {
      const response = await aiApi.get(
        `/curriculum/learning-profile/${userId}`
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _trackFlashcardDirection: async (data) => {
    try {
      const response = await aiApi.post(
        "/curriculum/flashcards/track-swipe",
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _trackFlashcardDirectionBatch: async (data) => {
    try {
      const response = await aiApi.post(
        "/curriculum/flashcards/track-swipe-batch",
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _generateSimulationExam: async (data) => {
    try {
      const response = await aiApi.post(
        "/curriculum/exam-simulation/generate",
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _evaluateSimulationExam: async (data) => {
    try {
      const response = await aiApi.post(
        "/curriculum/exam-simulation/evaluate",
        data
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _analyzeClasswork: async (data) => {
    try {
      const response = await aiApi.post("/curriculum/analyze-submission", data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  _getPrognosis: async (id) => {
    try {
      const response = await aiApi.get(`/curriculum/profile-prognosis/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
