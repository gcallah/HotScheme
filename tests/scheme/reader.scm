;; Reading source text

;; several expressions on one line
(define r 1) (define s 2) (+ r s)
;=> 3

;; comments are ignored
(+ 1 1) ; a comment between expressions
(+ 2 2)
;=> 4
;bug: a comment after the last expression gives "Unexpected end of input"
(+ 1 1) ; a trailing comment
;=> 2

;; extra whitespace and newlines
(   +
   1
      2   )
;=> 3

;; mismatched parentheses
(+ 1 2))
;error: Unmatched closing parenthesis
)
;error: Unmatched closing parenthesis
(+ 1
;error: Unexpected end of input

;; quit prints a farewell (the web and test builds keep running)
(quit)
;=> Goodbye from Hot Scheme!
