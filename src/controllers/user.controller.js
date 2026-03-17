import User from "../models/user.model.js";
import uploadOnCloudinary from "../config/cloudinary.config.js";
import axios from "axios";
import geminiResponse from "../../gemini.js";
export const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).select("-password");
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }
    return res.status(200).json({
      success: true,
      messages: "User found!",
      data: user,
    });
  } catch (error) {
    console.log("This is error while finding user:", error.message);
    return res.status(500).json({
      success: false,
      message: "User not exists.",
    });
  }
};

export const updateAssistant = async (req, res) => {
  try {
    const { assistantName, imageUrl } = req.body;

    if (!assistantName) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }
    let assistantImage = "";
    if (req.file) {
      assistantImage = await uploadOnCloudinary(req.file.path);
    } else {
      assistantImage = imageUrl;
    }
    const user = await User.findByIdAndUpdate(req.user.id, {
      assistantName,
      assistantImage,
    }).select("-password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }
    return res.status(200).json({
      success: true,
      message: "User updated successfully!",
      data: user,
    });
  } catch (error) {
    console.log("This is error while updating user:", error.message);
    return res.status(500).json({
      success: false,
      message: "User not found.",
    });
  }
};

export const askToAssistant = async (req,res) => {
  try {
  
    const { command } = req.body;
    const user = await User.findById(req.user.id);
    user.history.push(command)
    const userName = user.name;
    const assistantName = user.assistantName;
  
    const response = await geminiResponse(command, assistantName, userName);
    
    const jsonMatch = response.match(/{[\s\S]*}/);
    
    if (!jsonMatch) {
      res.status(400).json({
        success: false,
        message: "Sorry,I can't understand your message ",
      });
    }
    const gemResult = await JSON.parse(jsonMatch);
    const type = gemResult.type;
  
    switch (type) {
      case "get_date":
        return res.json({
          type,
          userInput: gemResult.userInput,
          response: `Current date is ${moment().format("YYYY-MM-DD")}`,
        });
        break;
      case "get_month":
        return res.json({
          type,
          userInput: gemResult.userInput,
          response: `Current month is ${moment().format("MMMM")}`,
        });
         break;
      case "get_year":
        return res.json({
          type,
          userInput: gemResult.userInput,
          response: `Current year is ${moment().format("YYYY")}`,
        });
         break;
      case "get_time":
        return res.json({
          type,
          userInput: gemResult.userInput,
          response: `Current time is ${moment().format("hh:mm:ss")}`,
        });
         break;
      case "get_day":
        return res.json({
          type,
          userInput: gemResult.userInput,
          response: `Current Day is ${moment().format("dddd")}`,
        });
         break;
      // case "google_search":
      // case "youtube_search":
      // case "youtube_play":
      // case "set_alarm":
      // case "set_timer":
      // case "alarm_cancel":
      // case "timer_cancel":
      // case "alarm_status":
      // case "timer_status":
      // case "weather":
      // case "weather_forecast":
      // case "news":
      // case "set_alarm":
      // case "set_timer":
      // case "alarm_cancel":
      // case "timer_cancel":
      // case "alarm_status":
      // case "timer_status":
      // case "weather":
      // case "weather_forecast":
      // case "news":
      // case "translate_text":
      // case "calculate":
      // case "reminder":
      // case "reminder_cancel":
      // case "play_music":
      // case "set_volume":
      // case "open_app":
      // case "app_control":
      // case "system_info":
      // case "system_command":
      // case "send_email":
      // case "call_number":
      // case "send_message":
      // case "send_whatsapp":
      // case "send_sms":
      // case "open_whatsapp":
      // case "open_instagram":
      // case "instagram_search":
      // case "instagram_post":
      // case "instagram_story":
      // case "open_facebook":
      // case "facebook_search":
      // case "facebook_post":
      // case "facebook_story":
      // case "open_twitter":
      // case "twitter_search":
      // case "twitter_post":
      // case "open_snapchat":
      // case "snapchat_story":
      // case "open_linkedin":
      // case "linkedin_search":
      // case "linkedin_post":
      // case "tiktok_post":
      // case "open_youtube":
      // case "search_files":
      // case "open_website":
      // case "shopping_search":
      // case "spotify_play":
      // case "spotify_pause":
      // case "spotify_next":
      // case "spotify_prev":
      // case "camera_open":
      // case "open_tiktok":
      // case "tiktok_search":
      // case "camera_take_photo":
      // case "flashlight_on":
      // case "flashlight_off":
      // case "camera_take_video":
      // case "bluetooth_on":
      // case "bluetooth_off":
      // case "wifi_on":
      // case "wifi_off":
      // case "mobile_data_on":
      // case "mobile_data_off":
      // case "battery_status":
      // case "screen_brightness_set":
      // case "screen_lock":
      // case "screen_unlock":
      case "general":
        return res.json({
          type,
          userInput: gemResult.userInput,
          response: gemResult.response,
        })
         break;
      default:
        return res.status(400).json({
          success:false,
          message:"Sorry,I can't understand the command"
        })

    }
  } catch (error) {}
};
