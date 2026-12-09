;; Strings, characters and vectors
;; The REPL shows strings and characters without quotes or #\.

;; strings
"hello"
;=> hello
(string-append "Hot" "Scheme")
;=> HotScheme
(string-append "a" "b" "c")
;=> abc
(string-append "a")
;=> a
(substring "hotscheme" 3 9)
;=> scheme
(substring "hello" 1 3)
;=> el
(substring "abc" 0 0)
;=>
(string-ref "hello" 1)
;=> e
(string->list "abc")
;=> ( #\a #\b #\c )
(list->string '(#\h #\i))
;=> hi
(list->string (reverse (string->list "abc")))
;=> cba
(define s "cat")
(string-set! s 0 #\b)
s
;=> bat
;bug: an out-of-range index crashes the interpreter instead of giving a Scheme error
(string-ref "abc" 9)
;error: HotScheme error

;; characters
#\a
;=> a
'(#\a #\b)
;=> ( #\a #\b )

;; vectors
(vector-ref #(10 20 30) 1)
;=> 20
(vector-length #(1 2 3))
;=> 3
(vector-length #())
;=> 0
(define v #(1 2 3))
(vector-set! v 0 99)
(vector-ref v 0)
;=> 99
;bug: a vector should print its contents, not #t
#(1 2 3)
;=> #(1 2 3)
;bug: an out-of-range index crashes the interpreter instead of giving a Scheme error
(vector-ref #(1 2 3) 5)
;error: HotScheme error
