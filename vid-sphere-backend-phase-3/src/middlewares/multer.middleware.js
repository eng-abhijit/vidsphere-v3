// import multer from "multer";

// const storage = multer.diskStorage({
//     destination: function (req, file, cb) {
//       cb(null, "./public/temp")
//     },
//     filename: function (req, file, cb) {
      
//       cb(null, file.originalname)
//     }
//   })
  
// export const upload = multer({ 
//     storage, 
// })

import multer from "multer";
import fs from "fs";
import path from "path";

const uploadDir = path.join(process.cwd(), "public", "temp");

const storage = multer.diskStorage({
    destination: function (req,file,cb){
       // create the folder if it doesn't exist yet, leave it untouched if it does
       if(!fs.existsSync(uploadDir)){
           fs.mkdirSync(uploadDir, { recursive: true });
       }
       cb(null, uploadDir);
    },
    filename:function (req,file,cb){
         cb(null, Date.now() + "-" + file.originalname)
    }
})
export const upload = multer({
    storage,
})



