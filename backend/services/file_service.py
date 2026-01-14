import logging
from math import log
import os
import re
import uuid
import tos
from pathlib import Path
from typing import Optional
from werkzeug.utils import secure_filename
from models.ImageFile import ImageFile
import hashlib
from config import get_config



class FileService:

    def __init__(self, upload_folder: str):
        """Initialize file service"""
        self.upload_folder = Path(upload_folder)
        self.upload_folder.mkdir(exist_ok=True, parents=True)
        config = get_config()
        self.ak = config.TOS_ACCESS_KEY
        self.sk = config.TOS_SECRET_KEY
        self.endpoint = config.TOS_ENDPOINT
        self.region = config.TOS_REGION
        self.bucket_name = config.TOS_BUCKET_NAME

    
    def _get_project_dir(self) -> Path:
        """Get project directory"""
        project_dir = self.upload_folder
        project_dir.mkdir(exist_ok=True, parents=True)
        return project_dir
    
    def _get_template_dir(self) -> Path:
        """Get template directory"""
        template_dir = self.upload_folder / "template"
        template_dir.mkdir(exist_ok=True, parents=True)
        return template_dir



    def save_template_image(self, file) -> str:
        """
        Save template image file
        
        Args:
            file: FileStorage object from Flask request
        
        Returns:
            Relative file path from upload folder
        """
        template_dir = self._get_template_dir()
        
        # Secure filename and add unique suffix
        original_filename = secure_filename(file.filename)
        ext = original_filename.rsplit('.', 1)[1].lower() if '.' in original_filename else 'png'
        filename = f"template-{uuid.uuid4().hex[:8]}.{ext}"
        
        filepath = template_dir / filename
        file.save(str(filepath))
        
        # Return relative path
        return filepath.relative_to(self.upload_folder).as_posix()


    def get_images_list(self) -> list:
        """
        Get images list
        
        Returns:
            List of image filenames
        """
        template_dir = self._get_template_dir()

        image_extensions = {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff', '.svg'}
        # 获取所有匹配扩展名的文件
        image_files = [
            ImageFile(f.name, f"/files/template/{f.name}") for f in template_dir.iterdir()
            if f.is_file() and f.suffix.lower() in image_extensions
        ]

        return image_files

    def md5_file(self, file) -> str:
        """
        计算MD5
        
        Args:
            file: FileStorage object from Flask request or file path string
        
        Returns:
            MD5 hash of the file
        """
        hash_md5 = hashlib.md5()
        
        if hasattr(file, 'read'):
            # If it's a FileStorage object (has read method)
            file.seek(0)  # Ensure we read from the beginning
            for chunk in iter(lambda: file.read(4096), b""):
                hash_md5.update(chunk)
            file.seek(0)  # Reset pointer for potential future reads
        else:
            # If it's a file path string
            with open(file, "rb") as f:
                for chunk in iter(lambda: f.read(4096), b""):
                    hash_md5.update(chunk)
        
        return hash_md5.hexdigest()

    def upload_to_tos(self, file) -> str:
        """
        Upload file to TOS
        
        Args:
            file: FileStorage object from Flask request
        
        Returns:
            TOS file path
        """
        # 实现上传到TOS的逻辑
        # 这里返回一个模拟的TOS路径
        
        bucket_url = f"https://{self.bucket_name}.{self.endpoint}"

        try:  
            md5_hash = self.md5_file(file)
            logging.info(f"md5_hash: {md5_hash}")
            client = tos.TosClientV2(self.ak, self.sk, self.endpoint, self.region)
            marker = ""
            result = client.list_objects(self.bucket_name, prefix=md5_hash, marker=marker)
            marker = result.next_marker
            objects = result.contents
            if objects:
                return f"{bucket_url}/{objects[0].key}"
            else:
                # Get file extension from FileStorage object
                filename = secure_filename(file.filename)
                suffix = '.' + filename.rsplit('.', 1)[1].lower() if '.' in filename else '.png'
                client.put_object(bucket_name, f"{md5_hash}{suffix}", content=file)
                return f"{bucket_url}/{md5_hash}{suffix}"
            # client.put_object(bucket_name, object_key, content='Hello World')
        except tos.exceptions.TosClientError as e:
            # 操作失败，捕获客户端异常，一般情况为非法请求参数或网络异常
            print('fail with client error, message:{}, cause: {}'.format(e.message, e.cause))
        except tos.exceptions.TosServerError as e:
            # 操作失败，捕获服务端异常，可从返回信息中获取详细错误信息
            print('fail with server error, code: {}'.format(e.code))
            # request id 可定位具体问题，强烈建议日志中保存
            print('error with request id: {}'.format(e.request_id))
            print('error with message: {}'.format(e.message))
            print('error with http code: {}'.format(e.status_code))
            print('error with ec: {}'.format(e.ec))
            print('error with request url: {}'.format(e.request_url))
        except Exception as e:
            print('fail with unknown error: {}'.format(e))



