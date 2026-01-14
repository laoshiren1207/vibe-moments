from flask import Blueprint, jsonify, request # 导入 Blueprint 和 request


echo_bp = Blueprint('echo', __name__)

@echo_bp.route('/echo', methods=['GET'])
def hello_world():
    return jsonify({"data": "Hello World"})