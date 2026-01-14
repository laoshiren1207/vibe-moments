class ImageFile: 
    """
    Image file model
    """
    fileName= ""
    filePath= ""

    def __init__(self, fileName="", filePath=""):
        self.fileName = fileName
        self.filePath = filePath

    def to_dict(self):
        return {
            "fileName": self.fileName,
            "filePath": self.filePath,
        }
        
    def __repr__(self):
        return f'<ImageFile {self.fileName}: {self.filePath}>'
