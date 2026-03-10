import Suggestion from "../../models/suggestionModel.js";
import ApiResponse from "../../utils/ApiResponse.js";

export const getAllSuggestions = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const queryParams = req.query;
    const suggestionType = queryParams?.type;
    // console.log(queryParams);
    if (!suggestionType) {
      const result = await Suggestion.find();
      return response.success(result, "Suggestions retrieved successfully");
    }
    const result = await Suggestion.find({ suggestionType });
    response.success(result, "Suggestions retrieved successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const deleteSuggestion = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const suggestion = await Suggestion.findByIdAndDelete(id);
    if (!suggestion) {
      return response.notFound("Suggestion not found");
    }
    response.success(suggestion, "Suggestion Deleted Successfully");
  } catch (error) {
    response.error(error.message);
  }
};
