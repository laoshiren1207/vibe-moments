import logging
from pathlib import Path
from services.ai_providers.open_ai_provider import OpenAITextProvider
from services.file_service import FileService
from config import get_config

logger = logging.getLogger(__name__)

class AiService:
    
    def __init__(self):
        """Initialize AI service with OpenAITextProvider"""
        config = get_config()
        self.config = config
        self.text_provider = OpenAITextProvider(
            api_key=config.OPENAI_API_KEY,
            api_base=config.OPENAI_API_BASE,
            model=config.TEXT_MODEL,
            img_model=config.IMAGE_MODEL
        )
    
    def generate_text(self, json_input):
        """
        Generate text using OpenAITextProvider
        
        Args:
            json_input: JSON object containing prompt information
            
        Returns:
            Generated text or stream response
        """
        try:
            
            _project_root = Path(__file__).parent.parent.parent

            file_str = json_input.get('file','')
            file_path = Path(f'{_project_root}/uploads/template/{file_str}')
            file_obj = file_path.open(mode='rb')
            file_service = FileService(self.config.UPLOAD_FOLDER)
            file_web_url = file_service.upload_to_tos(file_obj)
            prompt = json_input.get('prompt', '')
            # 创建消息结构
            messages = [
                {"type": "text", "text": f"用中文描述一下图片，控制在50个字左右。接着根据用户输入的内容【{prompt}】。回答问题"},
                {"type": "image_url", "image_url": {"url": file_web_url}}
            ]
            logging.info(f"prompt_template: {messages}")
            if not prompt:
                logging.error("No prompt provided in JSON input")
                return "Error: No prompt provided"
            
            # Generate text using OpenAITextProvider with streaming enabled
            return self.text_provider.generate_text(messages, stream=True)
            
        except Exception as e:
            logging.error(f"Error generating text: {str(e)}")
            return f"Error: {str(e)}"
    
    def generate_image(self, json_input):
        """
        Generate image using OpenAITextProvider
        
        Args:
            json_input: JSON object containing prompt information
            
        Returns:
            Generated image URL
        """
        try:
            prompt = json_input.get('prompt', '')
            if not prompt:
                logging.error("No prompt provided in JSON input")
                return "Error: No prompt provided"
            img = json_input.get('file', '')
            if not img:
                logging.error("No img provided in JSON input")
                return "Error: No img provided"

            file_web_url = ""
            if img.startswith(('http://', 'https://')):
                file_web_url = img
            else:
                _project_root = Path(__file__).parent.parent.parent
                file_path = Path(f'{_project_root}/uploads/template/{img}')
                file_obj = file_path.open(mode='rb')
                file_service = FileService(self.config.UPLOAD_FOLDER)
                file_web_url = file_service.upload_to_tos(file_obj)

            prompt_format = f"{prompt}"
            hint = json_input.get('hint', '')
            if hint:
                prompt_format += f"。注意：{hint}"
            # Generate image using OpenAITextProvider
            return self.text_provider.generate_image(prompt_format, file_web_url)
            
        except Exception as e:
            logging.error(f"Error generating image: {str(e)}")
            return f"Error: {str(e)}"