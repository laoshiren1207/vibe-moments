import logging
from flask import Blueprint, request, current_app
from utils.response import success_response, error_response, bad_request, not_found
from utils.valid_util import allowed_file
from services import FileService

template_bp = Blueprint('user_templates', __name__, url_prefix='/api/user_templates')


@template_bp.route('/template', methods=['POST'])
def upload_template():
    """
    Content-Type: multipart/form-data
    Form: file=@file.png
    """
    try:
        # Check if file is in request
        if 'file' not in request.files:
            return bad_request("没有上传文件")
        
        file = request.files['file']
        
        if file.filename == '':
            return bad_request("没有选择文件")
        if not allowed_file(file.filename, current_app.config['ALLOWED_EXTENSIONS']):
            return bad_request("不支持的文件类型. 支持以下类型: png, jpg, jpeg, gif, webp")
        file_service = FileService(current_app.config['UPLOAD_FOLDER'])
        file_path = file_service.save_template_image(file)
        # return success_response({'template_image_url': path})
        return success_response({'template_image_url': f'/files/template/{file_path.split("/")[-1]}'})
    
    except Exception as e:
        return error_response('SERVER_ERROR', str(e), 500)

        
@template_bp.route('/images', methods=['GET'])
def get_images_list():
    """
    Get images list
    """
    try:
        file_service = FileService(current_app.config['UPLOAD_FOLDER'])
        images_list = file_service.get_images_list()
        return success_response({
            'images_list': [img.to_dict() for img in images_list]
        })
    except Exception as e:
        return error_response('SERVER_ERROR', str(e), 500)
