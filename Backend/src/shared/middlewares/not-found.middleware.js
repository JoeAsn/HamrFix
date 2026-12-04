import ErrorAPI from "../errors/AppError.js";
function notFoundMiddleware(req , res , next){
    next(new ErrorAPI("The requested route does not exist.", 404));
}
export default notFoundMiddleware ;
