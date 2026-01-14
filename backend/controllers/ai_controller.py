import re
from flask import Blueprint, request, current_app
from utils.response import success_response, error_response, bad_request, not_found
from services import AiService

ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')

@ai_bp.route('/chat', methods=['POST'])
def chat():
    if not request.is_json:
        return bad_request("接口请求参数为空"), 400
    param = request.json

    required_fields = ['file', 'prompt']
    for field in required_fields:
        if field not in param:
            return bad_request(f"接口请求参数为空，缺少{field}"), 400
    ai_service = AiService()
    stream_response = ai_service.generate_text(json_input=param)

    # 设置SSE响应头
    def generate():
        try:
            for chunk in stream_response:
                # 处理每个流式响应块
                if chunk.choices and chunk.choices[0].delta and chunk.choices[0].delta.content:
                    content = chunk.choices[0].delta.content
                    # 发送SSE事件
                    yield f"data: {content}\n\n"
                # 发送结束事件
            yield "event: end\ndata: [DONE]\n\n"
        except Exception as e:
            # 发送错误事件
            yield f"event: error\ndata: {str(e)}\n\n"
        
    return current_app.response_class(
        generate(),
        mimetype='text/event-stream',
        headers={
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
        }
    )



@ai_bp.route('/image', methods=['POST'])
def generate_edit_image():
    if not request.is_json:
        return bad_request("接口请求参数为空"), 400
    param = request.json

    required_fields = ['file', 'prompt']
    for field in required_fields:
        if field not in param:
            return bad_request(f"接口请求参数为空，缺少{field}"), 400
    ai_service = AiService()
    img_url = ai_service.generate_image(json_input=param)
    return success_response(img_url)
