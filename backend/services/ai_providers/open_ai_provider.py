"""
OpenAI SDK implementation for text generation
"""
import logging
from openai import OpenAI
from .base import TextProvider
from config import get_config

logger = logging.getLogger(__name__)


class OpenAITextProvider(TextProvider):
    """Text generation using OpenAI SDK (compatible with Gemini via proxy)"""
    
    def __init__(self, api_key: str, api_base: str = None, 
    model: str = "gemini-3-flash-preview", 
    img_model: str = "gemini-3-flash-preview"):
        """
        Initialize OpenAI text provider
        
        Args:
            api_key: API key
            api_base: API base URL (e.g., https://aihubmix.com/v1)
            model: Model name to use
        """
        self.client = OpenAI(
            api_key=api_key,
            base_url=api_base,
            timeout=get_config().OPENAI_TIMEOUT,  # set timeout from config
            max_retries=get_config().OPENAI_MAX_RETRIES  # set max retries from config
        )
        self.model = model
        self.img_model=img_model
    
    def generate_text(self, prompt, thinking_budget: int = 1000, stream: bool = True) -> str:
        """
        Generate text using OpenAI SDK
        
        Args:
            prompt: The input prompt
            thinking_budget: Not used in OpenAI format, kept for interface compatibility
            stream: Whether to use streaming response
            
        Returns:
            Generated text or stream response
        """
        messages = [{"role": "user", "content": prompt}]

        logging.info(f"messages: {messages}")

        response = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            stream=stream
        )
        if not stream:
            return response.choices[0].message.content
        else:
            return response


    def generate_image(self, prompt, img : str ,thinking_budget: int = 1000) -> str:
        """
        Generate image using OpenAI SDK
        
        Args:
            prompt: The input prompt
            thinking_budget: Not used in OpenAI format, kept for interface compatibility
            
        Returns:
            Generated image URL
        """

        logging.info(f"img: {img}")
        logging.info(f"prompt: {prompt}")

        response = self.client.images.generate(
            model=self.img_model,
            prompt=prompt,
            size="2K",
            response_format="url",
            extra_body={
                "image": [img],
                "watermark": False,
            },
        )
        return response.data[0].url
